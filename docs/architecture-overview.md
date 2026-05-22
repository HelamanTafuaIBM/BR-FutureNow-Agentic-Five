# D365 Advanced Find Replica - Architecture Overview

## Technology Stack

### Frontend
- **Power Apps Component Framework (PCF)** with React
- TypeScript for type safety
- Fluent UI React components (Microsoft's design system)
- PCF provides native integration with Model-Driven Apps

### Backend/Data Layer
- **Microsoft Dataverse Web API** for data access
- Direct integration via PCF context
- No separate backend server needed

### Schema & Metadata
- **IBM Consulting Advantage Context Studio MCP Server**
- Provides lawncare business schema at runtime
- JSON-LD format schema definition

### Security
- D365 Security Roles (native)
- Field-level security via Dataverse
- Automatic security context from PCF

### Deployment
- Packaged as D365 Managed Solution
- Deployed as web resource within D365 environment

## Application Architecture

```mermaid
graph TB
    subgraph "User Interface Layer"
        PCF[PCF Control - React]
        UI[Fluent UI Components]
        PCF --> UI
    end
    
    subgraph "Business Logic Layer"
        QBuilder[Query Builder]
        FXMLGen[FetchXML Generator]
        SecFilter[Security Filter]
        QBuilder --> FXMLGen
        QBuilder --> SecFilter
    end
    
    subgraph "Data Access Layer"
        DVAPI[Dataverse Web API]
        MCP[MCP Server - Schema]
        SecCtx[Security Context]
    end
    
    subgraph "D365 Environment"
        Entities[Dataverse Entities]
        Roles[Security Roles]
        FieldSec[Field Security]
    end
    
    PCF --> QBuilder
    QBuilder --> DVAPI
    QBuilder --> MCP
    SecFilter --> SecCtx
    DVAPI --> Entities
    SecCtx --> Roles
    SecCtx --> FieldSec
```

## Component Breakdown

### 1. PCF Control (Main Container)
- Entry point for the application
- Manages React component lifecycle
- Provides Dataverse context to child components

### 2. Entity Selector
- Dropdown to select entity/table
- Filtered by user's read permissions
- Populated from MCP schema + security context

### 3. Query Builder Interface
- Dynamic form for building filter conditions
- Supports multiple condition rows
- AND/OR logic grouping
- Operator selection (equals, contains, greater than, etc.)

### 4. Field Selector
- Shows only fields user has access to
- Respects field-level security
- Displays field display names from schema

### 5. Results Grid
- Displays query results
- Sortable columns
- Pagination support
- Export capabilities

### 6. FetchXML Viewer/Exporter
- Shows generated FetchXML
- Copy to clipboard
- Download as .xml file
- Syntax highlighting

## Security Model

### Entity-Level Security
1. Query user's security roles via Dataverse API
2. Filter available entities based on read privileges
3. Only show entities user can access

### Field-Level Security
1. Query field security profiles for selected entity
2. Filter field list based on user's field permissions
3. Hide secured fields user cannot read

### Query Execution Security
- All queries executed in user's security context
- Dataverse enforces row-level security automatically
- No data leakage possible

## Data Flow

### Query Building Flow
1. User selects entity from dropdown
2. MCP provides entity schema (fields, types, relationships)
3. Security filter removes inaccessible fields
4. User builds query conditions
5. Generate FetchXML from conditions
6. Execute query via Dataverse Web API
7. Display results in grid

### Schema Loading Flow
1. PCF initializes
2. Connect to MCP server
3. Load lawncare business schema
4. Cache schema in component state
5. Merge with user's security context
6. Populate entity selector

## Key Features

### Phase 1: Basic Filtering
- Single entity queries
- Basic operators (equals, not equals, contains, etc.)
- Simple AND logic between conditions
- Results display
- FetchXML export

### Phase 2: Advanced Filtering
- OR logic support
- Condition grouping
- Date operators (last 7 days, this month, etc.)
- Null/Not Null checks
- In/Not In operators

### Phase 3: Related Entity Queries
- Link-entity support (joins)
- Related entity filtering
- Multi-level relationships
- Aggregate functions

### Phase 4: Advanced Features
- Saved queries
- Query templates
- Bulk operations
- Advanced FetchXML editing
- Query performance metrics

## Development Approach

### Local Development
1. Use PCF CLI for local testing
2. Mock MCP server responses
3. Test harness with sample data
4. Hot reload for rapid iteration

### Integration Testing
1. Deploy to test D365 environment
2. Test with real security roles
3. Validate MCP integration
4. Performance testing

### Deployment
1. Build PCF solution
2. Package as managed solution
3. Import to target D365 environment
4. Configure MCP connection
5. Assign security roles

## Technical Considerations

### Performance
- Lazy load entity metadata
- Cache schema data
- Paginate large result sets
- Debounce user input
- Optimize FetchXML queries

### Error Handling
- Graceful MCP connection failures
- Clear error messages for users
- Logging for troubleshooting
- Fallback to cached schema

### Accessibility
- WCAG 2.1 AA compliance
- Keyboard navigation
- Screen reader support
- High contrast mode

### Browser Support
- Modern browsers (Chrome, Edge, Firefox, Safari)
- IE11 not required (D365 dropped support)
- Mobile responsive design

---
*Architecture defined for D365 Advanced Find Replica with PCF + React*