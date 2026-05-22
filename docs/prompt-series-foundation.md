# Prompt Series: Foundation & Scaffolding

This document contains the foundational prompts to build the initial project structure for the D365 Advanced Find Replica application.

---

## PROMPT 1: Initialize PCF Project Structure

**Objective:** Set up the Power Apps Component Framework project with React and TypeScript.

**Prompt:**
```
Create a new Power Apps Component Framework (PCF) control project with the following specifications:

Project Name: AdvancedFindControl
Namespace: BRCICLSControls
Control Name: AdvancedFind
Template: React + TypeScript

Requirements:
1. Initialize PCF project using pac CLI
2. Configure for React with TypeScript
3. Set up Fluent UI React as the component library
4. Configure ESLint and Prettier for code quality
5. Add necessary npm dependencies:
   - @fluentui/react (v9)
   - react and react-dom
   - TypeScript definitions
6. Create basic folder structure:
   - /src/components (React components)
   - /src/services (API services)
   - /src/types (TypeScript interfaces)
   - /src/utils (utility functions)
   - /src/hooks (custom React hooks)
7. Configure ControlManifest.Input.xml with:
   - Control display name: "Advanced Find"
   - Description: "Role-based Advanced Find tool for Dynamics 365"
   - Property: entityName (string, optional)
   - Property: defaultView (string, optional)
8. Set up tsconfig.json with strict mode enabled
9. Create .gitignore for PCF projects
10. Initialize package.json with proper scripts (build, start, watch)

Deliverables:
- Complete PCF project structure
- Working build configuration
- README.md with setup instructions
- All configuration files properly set up
```

**Expected Output:**
- PCF project initialized and ready for development
- All dependencies installed
- Build system configured
- Project compiles without errors

---

## PROMPT 2: Create Core TypeScript Interfaces

**Objective:** Define TypeScript interfaces for the application's data structures.

**Prompt:**
```
Create comprehensive TypeScript interfaces for the Advanced Find application in /src/types/index.ts:

Required Interfaces:

1. IEntityMetadata
   - logicalName: string
   - displayName: string
   - primaryIdAttribute: string
   - primaryNameAttribute: string
   - attributes: IAttributeMetadata[]
   - isCustomEntity: boolean
   - objectTypeCode: number

2. IAttributeMetadata
   - logicalName: string
   - displayName: string
   - attributeType: AttributeType (enum)
   - isValidForRead: boolean
   - isSecured: boolean
   - requiredLevel: RequirementLevel (enum)
   - maxLength?: number
   - targets?: string[] (for lookup fields)
   - options?: IOptionSetValue[] (for picklist fields)

3. IQueryCondition
   - id: string (unique identifier)
   - entityName: string
   - attributeName: string
   - operator: ConditionOperator (enum)
   - value: any
   - values?: any[] (for 'in' operator)

4. IQueryGroup
   - id: string
   - operator: LogicalOperator ('and' | 'or')
   - conditions: IQueryCondition[]
   - groups?: IQueryGroup[] (for nested groups)

5. IQueryDefinition
   - entityName: string
   - columns: string[] (selected columns)
   - filter: IQueryGroup
   - orderBy?: IOrderExpression[]
   - top?: number
   - distinct?: boolean

6. ISecurityContext
   - userId: string
   - businessUnitId: string
   - roles: ISecurityRole[]
   - fieldSecurityProfiles: IFieldSecurityProfile[]

7. ISecurityRole
   - roleId: string
   - roleName: string
   - privileges: IPrivilege[]

8. IPrivilege
   - privilegeId: string
   - privilegeName: string
   - privilegeType: PrivilegeType (enum)
   - depth: PrivilegeDepth (enum)

Required Enums:

1. AttributeType: String, Integer, Decimal, DateTime, Boolean, Lookup, Picklist, Money, Memo, etc.
2. ConditionOperator: Equal, NotEqual, Contains, BeginsWith, EndsWith, GreaterThan, LessThan, In, NotIn, Null, NotNull, etc.
3. LogicalOperator: And, Or
4. RequirementLevel: None, SystemRequired, ApplicationRequired, Recommended
5. PrivilegeType: Create, Read, Write, Delete, Append, AppendTo, Assign, Share
6. PrivilegeDepth: Basic, Local, Deep, Global

Additional Requirements:
- Add JSDoc comments for all interfaces and properties
- Export all types from index.ts
- Include utility type guards (e.g., isLookupAttribute, isPicklistAttribute)
- Add validation helper types

Deliverables:
- Complete type definitions in /src/types/index.ts
- Type guards and utility functions
- Comprehensive JSDoc documentation
```

**Expected Output:**
- Strongly-typed interfaces for all data structures
- Type safety throughout the application
- IntelliSense support in IDE

---

## PROMPT 3: Set Up MCP Server Integration Layer

**Objective:** Create the service layer for connecting to IBM Consulting Advantage MCP server.

**Prompt:**
```
Create an MCP server integration service in /src/services/mcpService.ts:

Requirements:

1. MCPService Class with methods:
   - initialize(serverUrl: string, apiKey?: string): Promise<void>
   - getSchema(): Promise<IEntityMetadata[]>
   - getEntityMetadata(entityName: string): Promise<IEntityMetadata>
   - refreshSchema(): Promise<void>
   - isConnected(): boolean

2. Schema Caching:
   - Cache schema data in memory
   - Implement cache expiration (configurable TTL)
   - Provide cache invalidation method
   - Handle cache misses gracefully

3. Error Handling:
   - Custom error types (MCPConnectionError, MCPSchemaError)
   - Retry logic with exponential backoff
   - Timeout handling
   - Detailed error logging

4. Schema Transformation:
   - Parse JSON-LD schema format from MCP
   - Transform to IEntityMetadata format
   - Handle Schema.org vocabulary mappings
   - Extract entity relationships

5. Connection Management:
   - Health check endpoint
   - Reconnection logic
   - Connection status events
   - Graceful degradation if MCP unavailable

6. Configuration:
   - Support for environment-specific endpoints
   - API key management
   - Request timeout configuration
   - Retry policy configuration

Implementation Notes:
- Use fetch API for HTTP requests
- Implement as singleton pattern
- Add TypeScript strict null checks
- Include comprehensive error messages
- Log all MCP interactions for debugging

Test Scenarios to Handle:
- MCP server unavailable
- Invalid schema format
- Network timeout
- Partial schema data
- Schema version mismatch

Deliverables:
- /src/services/mcpService.ts with complete implementation
- /src/services/mcpService.test.ts with unit tests
- Error handling for all edge cases
- JSDoc documentation for all public methods
```

**Expected Output:**
- Robust MCP integration service
- Cached schema data
- Error handling and retry logic
- Unit tests for service

---

## PROMPT 4: Create Dataverse API Service

**Objective:** Build the service layer for interacting with Dataverse Web API.

**Prompt:**
```
Create a Dataverse API service in /src/services/dataverseService.ts:

Requirements:

1. DataverseService Class with methods:
   - initialize(context: ComponentFramework.Context<IInputs>): void
   - executeQuery(query: IQueryDefinition): Promise<any[]>
   - getEntityMetadata(entityName: string): Promise<IEntityMetadata>
   - getUserSecurityContext(): Promise<ISecurityContext>
   - retrieveMultiple(entityName: string, fetchXml: string): Promise<any[]>
   - retrieveRecord(entityName: string, id: string, columns?: string[]): Promise<any>

2. FetchXML Generation:
   - Convert IQueryDefinition to FetchXML
   - Handle complex filter conditions
   - Support AND/OR logic groups
   - Generate proper XML structure
   - Escape special characters
   - Validate FetchXML syntax

3. Security Context Retrieval:
   - Get current user's security roles
   - Retrieve field security profiles
   - Query entity privileges
   - Cache security context
   - Handle privilege depth (Basic, Local, Deep, Global)

4. Query Execution:
   - Execute FetchXML queries via Web API
   - Handle pagination (>5000 records)
   - Parse response data
   - Transform to typed objects
   - Handle lookup values
   - Format date/time values

5. Error Handling:
   - Parse Dataverse error responses
   - Handle authentication errors
   - Handle privilege errors
   - Provide user-friendly error messages
   - Log errors for debugging

6. Performance Optimization:
   - Batch requests where possible
   - Implement request throttling
   - Cache metadata
   - Minimize API calls
   - Use $select to limit columns

7. Security Filtering:
   - Filter entities by user privileges
   - Filter attributes by field security
   - Respect row-level security
   - Handle secured fields gracefully

Implementation Notes:
- Use PCF context.webAPI for API calls
- Implement proper TypeScript typing
- Add request/response logging
- Handle async operations properly
- Use modern async/await syntax

Helper Functions to Include:
- buildFetchXml(query: IQueryDefinition): string
- parseFetchXmlResponse(response: any): any[]
- filterEntitiesByPrivilege(entities: IEntityMetadata[], context: ISecurityContext): IEntityMetadata[]
- filterAttributesBySecurity(attributes: IAttributeMetadata[], context: ISecurityContext): IAttributeMetadata[]

Deliverables:
- /src/services/dataverseService.ts with complete implementation
- /src/services/fetchXmlBuilder.ts for FetchXML generation
- /src/services/securityFilter.ts for security filtering
- Unit tests for all services
- Integration test examples
```

**Expected Output:**
- Complete Dataverse integration
- FetchXML generation capability
- Security context management
- Query execution with pagination

---

## PROMPT 5: Create Base React Component Structure

**Objective:** Set up the main React component hierarchy and layout.

**Prompt:**
```
Create the base React component structure for the Advanced Find control:

Component Hierarchy:

1. AdvancedFindControl (Main Container)
   Location: /src/components/AdvancedFindControl.tsx
   Responsibilities:
   - Initialize services (MCP, Dataverse)
   - Manage global state
   - Handle PCF lifecycle
   - Provide context to child components
   - Error boundary

2. EntitySelector Component
   Location: /src/components/EntitySelector.tsx
   Props:
   - entities: IEntityMetadata[]
   - selectedEntity: string | null
   - onEntityChange: (entityName: string) => void
   - disabled: boolean
   Responsibilities:
   - Display entity dropdown
   - Filter by user permissions
   - Show entity display names
   - Handle selection changes

3. QueryBuilder Component
   Location: /src/components/QueryBuilder.tsx
   Props:
   - entityMetadata: IEntityMetadata
   - query: IQueryDefinition
   - onQueryChange: (query: IQueryDefinition) => void
   Responsibilities:
   - Manage query conditions
   - Handle condition groups
   - Add/remove conditions
   - Toggle AND/OR logic

4. ConditionRow Component
   Location: /src/components/ConditionRow.tsx
   Props:
   - condition: IQueryCondition
   - attributes: IAttributeMetadata[]
   - onConditionChange: (condition: IQueryCondition) => void
   - onRemove: () => void
   Responsibilities:
   - Display single condition
   - Attribute selector
   - Operator selector
   - Value input (dynamic based on type)
   - Remove button

5. ResultsGrid Component
   Location: /src/components/ResultsGrid.tsx
   Props:
   - data: any[]
   - columns: IAttributeMetadata[]
   - loading: boolean
   - onSort: (column: string, direction: 'asc' | 'desc') => void
   Responsibilities:
   - Display query results
   - Sortable columns
   - Pagination
   - Loading state
   - Empty state

6. FetchXmlViewer Component
   Location: /src/components/FetchXmlViewer.tsx
   Props:
   - fetchXml: string
   - onCopy: () => void
   - onDownload: () => void
   Responsibilities:
   - Display formatted FetchXML
   - Syntax highlighting
   - Copy to clipboard
   - Download as file

Layout Requirements:
- Use Fluent UI Stack for layout
- Responsive design
- Proper spacing and padding
- Loading states for all async operations
- Error states with retry options
- Accessibility (ARIA labels, keyboard navigation)

State Management:
- Use React Context for global state
- Local state for component-specific data
- Custom hooks for reusable logic

Styling:
- Use Fluent UI theme tokens
- Consistent spacing (8px grid)
- Proper color contrast
- Support for high contrast mode

Deliverables:
- All component files with TypeScript
- Proper prop types and interfaces
- Basic styling with Fluent UI
- Component documentation
- Storybook stories (optional but recommended)
```

**Expected Output:**
- Complete component hierarchy
- Proper React patterns
- Fluent UI integration
- Responsive layout

---

## PROMPT 6: Implement State Management

**Objective:** Set up React Context and custom hooks for state management.

**Prompt:**
```
Create state management infrastructure for the Advanced Find application:

1. Application Context
   Location: /src/context/AppContext.tsx
   State to Manage:
   - entities: IEntityMetadata[]
   - selectedEntity: IEntityMetadata | null
   - query: IQueryDefinition
   - results: any[]
   - loading: boolean
   - error: Error | null
   - securityContext: ISecurityContext | null
   - mcpConnected: boolean

   Actions:
   - setSelectedEntity(entity: IEntityMetadata): void
   - updateQuery(query: IQueryDefinition): void
   - executeQuery(): Promise<void>
   - clearResults(): void
   - setError(error: Error): void
   - clearError(): void

2. Custom Hooks
   Location: /src/hooks/

   a. useDataverse.ts
      - Wraps DataverseService
      - Provides typed methods
      - Handles loading states
      - Error handling

   b. useMCPSchema.ts
      - Loads schema from MCP
      - Caches schema data
      - Handles refresh
      - Connection status

   c. useQueryBuilder.ts
      - Manages query state
      - Add/remove conditions
      - Add/remove groups
      - Validate query

   d. useSecurityFilter.ts
      - Filters entities by privileges
      - Filters attributes by field security
      - Checks user permissions
      - Caches security context

   e. useFetchXml.ts
      - Generates FetchXML from query
      - Validates FetchXML
      - Formats for display
      - Handles export

3. State Persistence (Optional)
   - Save query to local storage
   - Restore on component mount
   - Clear on logout
   - Version management

Implementation Requirements:
- Use TypeScript generics for type safety
- Implement proper error boundaries
- Add loading states for all async operations
- Memoize expensive computations
- Use useCallback for event handlers
- Use useMemo for derived state

Testing:
- Unit tests for all hooks
- Test error scenarios
- Test loading states
- Test state updates

Deliverables:
- AppContext with provider
- All custom hooks
- Hook tests
- Usage documentation
```

**Expected Output:**
- Centralized state management
- Reusable custom hooks
- Type-safe state updates
- Comprehensive tests

---

## PROMPT 7: Create Development Environment Setup

**Objective:** Set up local development environment with mock data and test harness.

**Prompt:**
```
Create a development environment setup for local testing without D365:

1. Mock Data Generator
   Location: /src/mocks/mockData.ts
   Generate:
   - Sample entity metadata (Clients, Appointments, Pros, WorkOrders, Payments)
   - Sample attribute metadata for each entity
   - Sample security context with roles
   - Sample query results
   - Use the lawncare business schema from brcicls_schema.jsonld

2. Mock MCP Server
   Location: /src/mocks/mockMcpService.ts
   Implement:
   - Mock MCPService class
   - Return mock schema data
   - Simulate network delays
   - Simulate connection errors
   - Toggle between success/error states

3. Mock Dataverse Service
   Location: /src/mocks/mockDataverseService.ts
   Implement:
   - Mock DataverseService class
   - Return mock query results
   - Simulate pagination
   - Simulate security filtering
   - Generate realistic data

4. Test Harness
   Location: /src/dev/TestHarness.tsx
   Features:
   - Standalone React app for testing
   - Toggle between mock/real services
   - Control panel for testing scenarios
   - Error injection controls
   - Performance monitoring
   - State inspector

5. Development Scripts
   Location: package.json
   Add scripts:
   - npm run dev (start test harness)
   - npm run test (run unit tests)
   - npm run test:watch (watch mode)
   - npm run lint (ESLint)
   - npm run format (Prettier)
   - npm run build:dev (development build)
   - npm run build:prod (production build)

6. Environment Configuration
   Location: /src/config/
   Files:
   - config.dev.ts (development settings)
   - config.prod.ts (production settings)
   - config.ts (environment selector)

7. Sample Data
   Location: /src/mocks/sampleData/
   Files:
   - clients.json (sample client records)
   - appointments.json (sample appointments)
   - pros.json (sample service providers)
   - workorders.json (sample work orders)
   - payments.json (sample payments)

Requirements:
- Use actual schema from brcicls_schema.jsonld
- Generate realistic test data
- Support multiple test scenarios
- Easy to switch between mock/real
- Hot reload for development

Deliverables:
- Complete mock infrastructure
- Test harness application
- Sample data files
- Development documentation
- Setup instructions in README
```

**Expected Output:**
- Local development environment
- Mock services for testing
- Sample data based on lawncare schema
- Test harness for UI development

---

## Summary

These foundational prompts will establish:
1. ✅ PCF project structure with React + TypeScript
2. ✅ Type-safe interfaces and enums
3. ✅ MCP server integration
4. ✅ Dataverse API integration
5. ✅ React component hierarchy
6. ✅ State management infrastructure
7. ✅ Development environment

**Next Steps:** After completing these foundational prompts, proceed to the intermediate prompt series for implementing core functionality.

---
*Foundation Prompt Series for D365 Advanced Find Replica*