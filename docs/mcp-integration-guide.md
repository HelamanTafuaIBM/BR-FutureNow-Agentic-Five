# MCP Server Integration Guide

This document provides detailed guidance for integrating the IBM Consulting Advantage Context Studio MCP Server with the D365 Advanced Find Replica application.

---

## Overview

The MCP (Model Context Protocol) Server provides the lawncare business schema at runtime, enabling the Advanced Find application to understand entity structures, field types, relationships, and metadata without hardcoding schema information.

---

## MCP Server Architecture

### Purpose

The MCP Server serves as a **schema metadata provider** that:
- Delivers entity and attribute metadata
- Provides field type information
- Supplies relationship definitions
- Offers business context and descriptions
- Enables dynamic schema discovery

### Data Format

The MCP Server provides schema data in **JSON-LD format** using Schema.org vocabulary, as defined in [`brcicls_schema.jsonld`](../brcicls_schema.jsonld:1).

---

## Integration Points

### 1. Schema Loading

**When:** Application initialization
**What:** Load complete schema from MCP server
**How:** HTTP GET request to MCP endpoint

```typescript
// Example: Load schema on app init
async function loadSchemaFromMCP(): Promise<IEntityMetadata[]> {
  const response = await fetch(`${mcpServerUrl}/schema`);
  const jsonld = await response.json();
  return transformJsonLdToMetadata(jsonld);
}
```

### 2. Entity Metadata Retrieval

**When:** User selects an entity
**What:** Get detailed metadata for specific entity
**How:** HTTP GET request with entity name parameter

```typescript
// Example: Get entity metadata
async function getEntityMetadata(entityName: string): Promise<IEntityMetadata> {
  const response = await fetch(`${mcpServerUrl}/schema/entity/${entityName}`);
  return await response.json();
}
```

### 3. Schema Refresh

**When:** User requests refresh or cache expires
**What:** Reload schema from MCP server
**How:** Clear cache and reload

```typescript
// Example: Refresh schema
async function refreshSchema(): Promise<void> {
  clearSchemaCache();
  await loadSchemaFromMCP();
}
```

---

## MCP Server Endpoints

### Required Endpoints

#### 1. Get Complete Schema
```
GET /schema
```

**Response:**
```json
{
  "@context": {
    "@vocab": "https://schema.org/",
    "brcicls": "https://example.org/brcicls/"
  },
  "@type": "DataCatalog",
  "name": "BRCICLS Schema",
  "dataset": [
    {
      "@type": "Dataset",
      "name": "Clients",
      "variableMeasured": [...]
    }
  ]
}
```

#### 2. Get Entity Metadata
```
GET /schema/entity/{entityName}
```

**Response:**
```json
{
  "@type": "Dataset",
  "name": "Clients",
  "description": "Schema definition for Clients table",
  "variableMeasured": [
    {
      "@type": "PropertyValue",
      "propertyID": "brcicls_fname",
      "name": "brcicls_fname",
      "dataType": "string",
      "valueRequired": true
    }
  ]
}
```

#### 3. Health Check
```
GET /health
```

**Response:**
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "timestamp": "2026-05-21T20:00:00Z"
}
```

### Optional Endpoints

#### 4. Get Relationships
```
GET /schema/relationships/{entityName}
```

**Response:**
```json
{
  "entityName": "Appointments",
  "relationships": [
    {
      "name": "brcicls_appointment_client",
      "relatedEntity": "Clients",
      "type": "N:1",
      "referencingAttribute": "brcicls_clientid"
    }
  ]
}
```

#### 5. Search Schema
```
GET /schema/search?q={searchTerm}
```

**Response:**
```json
{
  "results": [
    {
      "type": "entity",
      "name": "Clients",
      "displayName": "Clients"
    },
    {
      "type": "attribute",
      "entityName": "Clients",
      "name": "brcicls_fname",
      "displayName": "First Name"
    }
  ]
}
```

---

## JSON-LD Schema Transformation

### Schema.org to IEntityMetadata

The MCP server provides data in JSON-LD format using Schema.org vocabulary. The application must transform this to internal TypeScript interfaces.

#### Mapping Rules

| JSON-LD Property | IEntityMetadata Property | Notes |
|------------------|-------------------------|-------|
| `name` | `logicalName` | Entity logical name |
| `name` | `displayName` | Use as display name if no alternateName |
| `variableMeasured` | `attributes` | Array of attributes |
| `@id` | `entityId` | Unique identifier |

| JSON-LD Property | IAttributeMetadata Property | Notes |
|------------------|----------------------------|-------|
| `propertyID` | `logicalName` | Attribute logical name |
| `name` | `logicalName` | Fallback if no propertyID |
| `alternateName` | `displayName` | User-friendly name |
| `dataType` | `attributeType` | Map to AttributeType enum |
| `valueRequired` | `requiredLevel` | Map to RequirementLevel |
| `description` | `description` | Field description |

#### Data Type Mapping

| JSON-LD dataType | AttributeType | Notes |
|------------------|---------------|-------|
| `string` | `String` | Text field |
| `text` | `Memo` | Multi-line text |
| `Email` | `String` | Email address |
| `Phone` | `String` | Phone number |
| `integer` | `Integer` | Whole number |
| `decimal` | `Decimal` | Decimal number |
| `Money` | `Money` | Currency |
| `DateTime` | `DateTime` | Date and time |
| `boolean` | `Boolean` | Yes/No |
| `Lookup` | `Lookup` | Reference to another entity |
| `Picklist` | `Picklist` | Option set |
| `calc/string` | `String` | Calculated field |

#### Transformation Function

```typescript
function transformJsonLdToMetadata(jsonld: any): IEntityMetadata[] {
  const entities: IEntityMetadata[] = [];
  
  for (const dataset of jsonld.dataset) {
    const entity: IEntityMetadata = {
      logicalName: dataset.name,
      displayName: dataset.alternateName || dataset.name,
      description: dataset.description,
      attributes: [],
      isCustomEntity: dataset.name.startsWith('brcicls_'),
      primaryIdAttribute: `${dataset.name}id`,
      primaryNameAttribute: determinePrimaryName(dataset),
      objectTypeCode: 0 // Will be populated from Dataverse
    };
    
    for (const variable of dataset.variableMeasured) {
      const attribute: IAttributeMetadata = {
        logicalName: variable.propertyID || variable.name,
        displayName: variable.alternateName || variable.name,
        attributeType: mapDataType(variable.dataType),
        isValidForRead: true,
        isSecured: false, // Will be determined from Dataverse
        requiredLevel: mapRequirementLevel(variable.valueRequired, variable.requirementLevel),
        description: variable.description,
        maxLength: variable.maxLength
      };
      
      entity.attributes.push(attribute);
    }
    
    entities.push(entity);
  }
  
  return entities;
}

function mapDataType(jsonldType: string): AttributeType {
  const typeMap: Record<string, AttributeType> = {
    'string': AttributeType.String,
    'text': AttributeType.Memo,
    'Email': AttributeType.String,
    'Phone': AttributeType.String,
    'integer': AttributeType.Integer,
    'decimal': AttributeType.Decimal,
    'Money': AttributeType.Money,
    'DateTime': AttributeType.DateTime,
    'boolean': AttributeType.Boolean,
    'Lookup': AttributeType.Lookup,
    'Picklist': AttributeType.Picklist
  };
  
  return typeMap[jsonldType] || AttributeType.String;
}

function mapRequirementLevel(valueRequired: boolean, requirementLevel?: string): RequirementLevel {
  if (requirementLevel === 'Business Required') {
    return RequirementLevel.ApplicationRequired;
  } else if (requirementLevel === 'Business Recommended') {
    return RequirementLevel.Recommended;
  }
  return RequirementLevel.None;
}
```

---

## Connection Configuration

### Configuration Options

```typescript
interface IMCPConfig {
  serverUrl: string;           // MCP server endpoint
  apiKey?: string;             // Optional API key for authentication
  timeout: number;             // Request timeout in milliseconds
  retryAttempts: number;       // Number of retry attempts
  retryDelay: number;          // Delay between retries in milliseconds
  cacheTimeout: number;        // Cache TTL in seconds
  enableCompression: boolean;  // Enable gzip compression
  enableLogging: boolean;      // Enable request/response logging
}
```

### Environment-Specific Configuration

**Development:**
```json
{
  "serverUrl": "http://localhost:3000/mcp",
  "timeout": 30000,
  "retryAttempts": 3,
  "retryDelay": 1000,
  "cacheTimeout": 300,
  "enableCompression": false,
  "enableLogging": true
}
```

**Production:**
```json
{
  "serverUrl": "https://mcp.example.com/api",
  "apiKey": "encrypted-api-key",
  "timeout": 10000,
  "retryAttempts": 3,
  "retryDelay": 2000,
  "cacheTimeout": 1800,
  "enableCompression": true,
  "enableLogging": false
}
```

---

## Error Handling

### Error Types

```typescript
enum MCPErrorType {
  ConnectionError = 'CONNECTION_ERROR',
  TimeoutError = 'TIMEOUT_ERROR',
  AuthenticationError = 'AUTHENTICATION_ERROR',
  SchemaError = 'SCHEMA_ERROR',
  ParseError = 'PARSE_ERROR',
  UnknownError = 'UNKNOWN_ERROR'
}

class MCPError extends Error {
  constructor(
    public type: MCPErrorType,
    message: string,
    public details?: any
  ) {
    super(message);
    this.name = 'MCPError';
  }
}
```

### Error Handling Strategy

```typescript
async function loadSchemaWithErrorHandling(): Promise<IEntityMetadata[]> {
  try {
    return await loadSchemaFromMCP();
  } catch (error) {
    if (error instanceof MCPError) {
      switch (error.type) {
        case MCPErrorType.ConnectionError:
          // Fallback to cached schema or Dataverse metadata
          return await loadSchemaFromCache() || await loadSchemaFromDataverse();
        
        case MCPErrorType.TimeoutError:
          // Retry with exponential backoff
          return await retryWithBackoff(() => loadSchemaFromMCP());
        
        case MCPErrorType.AuthenticationError:
          // Refresh authentication and retry
          await refreshAuthentication();
          return await loadSchemaFromMCP();
        
        case MCPErrorType.SchemaError:
          // Log error and use fallback
          console.error('Schema validation failed:', error.details);
          return await loadSchemaFromDataverse();
        
        default:
          throw error;
      }
    }
    throw error;
  }
}
```

---

## Caching Strategy

### Cache Implementation

```typescript
class SchemaCache {
  private cache: Map<string, CacheEntry> = new Map();
  private ttl: number = 1800000; // 30 minutes
  
  set(key: string, value: any): void {
    this.cache.set(key, {
      value,
      timestamp: Date.now()
    });
  }
  
  get(key: string): any | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    
    if (Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(key);
      return null;
    }
    
    return entry.value;
  }
  
  clear(): void {
    this.cache.clear();
  }
  
  invalidate(key: string): void {
    this.cache.delete(key);
  }
}

interface CacheEntry {
  value: any;
  timestamp: number;
}
```

### Cache Keys

- `schema:full` - Complete schema
- `schema:entity:{entityName}` - Entity metadata
- `schema:relationships:{entityName}` - Entity relationships
- `schema:version` - Schema version

---

## Performance Optimization

### Best Practices

1. **Load Schema Once:** Load complete schema on initialization
2. **Cache Aggressively:** Cache schema data with appropriate TTL
3. **Lazy Load Details:** Load entity details only when needed
4. **Batch Requests:** Combine multiple entity requests if possible
5. **Compress Responses:** Enable gzip compression
6. **Monitor Performance:** Track request times and cache hit rates

### Performance Metrics

Track:
- Schema load time
- Cache hit rate
- Request success rate
- Average response time
- Error rate

---

## Security Considerations

### Authentication

Options:
1. **API Key:** Simple key-based authentication
2. **OAuth 2.0:** Token-based authentication
3. **Azure AD:** Enterprise authentication
4. **Certificate:** Mutual TLS authentication

### Data Security

- Use HTTPS for all connections
- Encrypt API keys in configuration
- Validate SSL certificates
- Implement request signing
- Rate limit requests

### Access Control

- Restrict MCP server access by IP
- Implement role-based access
- Audit all schema requests
- Monitor for suspicious activity

---

## Testing MCP Integration

### Unit Tests

```typescript
describe('MCPService', () => {
  it('should load schema from MCP server', async () => {
    const schema = await mcpService.getSchema();
    expect(schema).toBeDefined();
    expect(schema.length).toBeGreaterThan(0);
  });
  
  it('should handle connection errors gracefully', async () => {
    mockMCPServer.simulateError('CONNECTION_ERROR');
    const schema = await mcpService.getSchema();
    expect(schema).toEqual(cachedSchema);
  });
  
  it('should transform JSON-LD to metadata correctly', () => {
    const jsonld = loadTestJsonLd();
    const metadata = transformJsonLdToMetadata(jsonld);
    expect(metadata[0].logicalName).toBe('Clients');
    expect(metadata[0].attributes.length).toBeGreaterThan(0);
  });
});
```

### Integration Tests

```typescript
describe('MCP Integration', () => {
  it('should load schema and execute query', async () => {
    await mcpService.initialize(mcpConfig);
    const entities = await mcpService.getSchema();
    const clientEntity = entities.find(e => e.logicalName === 'Clients');
    
    const query: IQueryDefinition = {
      entityName: 'Clients',
      columns: ['brcicls_fname', 'brcicls_lname'],
      filter: { /* ... */ }
    };
    
    const results = await dataverseService.executeQuery(query);
    expect(results).toBeDefined();
  });
});
```

---

## Troubleshooting

### Common Issues

**Issue:** MCP server not responding
- **Check:** Network connectivity
- **Check:** Server URL configuration
- **Check:** Firewall rules
- **Solution:** Use cached schema or fallback to Dataverse

**Issue:** Schema transformation fails
- **Check:** JSON-LD format validity
- **Check:** Required properties present
- **Check:** Data type mappings
- **Solution:** Log error details and use fallback

**Issue:** Authentication fails
- **Check:** API key validity
- **Check:** Token expiration
- **Check:** Permissions
- **Solution:** Refresh authentication

**Issue:** Slow schema loading
- **Check:** Network latency
- **Check:** Server performance
- **Check:** Response size
- **Solution:** Enable compression, implement caching

---

## Monitoring and Logging

### Logging Strategy

```typescript
class MCPLogger {
  logRequest(url: string, method: string): void {
    console.log(`[MCP] ${method} ${url}`);
  }
  
  logResponse(url: string, status: number, duration: number): void {
    console.log(`[MCP] Response ${status} in ${duration}ms`);
  }
  
  logError(error: MCPError): void {
    console.error(`[MCP] Error: ${error.type} - ${error.message}`, error.details);
  }
  
  logCacheHit(key: string): void {
    console.log(`[MCP] Cache hit: ${key}`);
  }
  
  logCacheMiss(key: string): void {
    console.log(`[MCP] Cache miss: ${key}`);
  }
}
```

### Monitoring Metrics

Track:
- Request count
- Success rate
- Error rate
- Average response time
- Cache hit rate
- Schema version
- Last successful sync

---

## Future Enhancements

### Planned Features

1. **Real-time Schema Updates:** WebSocket connection for live updates
2. **Schema Versioning:** Track and manage schema versions
3. **Partial Schema Loading:** Load only required entities
4. **Schema Validation:** Validate schema against JSON Schema
5. **Schema Diff:** Compare schema versions
6. **Schema Migration:** Handle schema changes gracefully

---

*MCP Integration Guide for D365 Advanced Find Replica*