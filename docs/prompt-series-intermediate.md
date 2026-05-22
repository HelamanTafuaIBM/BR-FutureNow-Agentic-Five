# Prompt Series: Intermediate - Core Functionality

This document contains prompts for implementing the core functionality of the D365 Advanced Find Replica application.

---

## PROMPT 8: Implement Entity Selector with Security Filtering

**Objective:** Build the entity selector component with role-based access control.

**Prompt:**
```
Implement the EntitySelector component with security filtering:

Component Requirements:

1. Entity Dropdown
   Location: /src/components/EntitySelector.tsx
   Features:
   - Fluent UI Dropdown component
   - Display entity display names
   - Show entity icons (if available)
   - Group by custom/system entities
   - Search/filter functionality
   - Loading state while fetching entities
   - Error state if entities fail to load

2. Security Filtering Logic
   Location: /src/utils/securityFilter.ts
   Functions:
   - filterEntitiesByReadPrivilege(entities: IEntityMetadata[], securityContext: ISecurityContext): IEntityMetadata[]
   - hasEntityPrivilege(entityName: string, privilegeType: PrivilegeType, securityContext: ISecurityContext): boolean
   - getEntityPrivilegeDepth(entityName: string, securityContext: ISecurityContext): PrivilegeDepth

   Implementation:
   - Check user's security roles
   - Verify read privilege for each entity
   - Consider privilege depth (Basic, Local, Deep, Global)
   - Handle system entities vs custom entities
   - Cache privilege checks for performance

3. Entity Metadata Loading
   - Load from MCP server first (lawncare schema)
   - Fallback to Dataverse metadata if MCP unavailable
   - Merge MCP schema with Dataverse metadata
   - Cache entity list
   - Refresh on demand

4. User Experience
   - Show entity count in dropdown
   - Display "No entities available" if user has no read access
   - Show loading spinner during fetch
   - Display error message with retry button
   - Remember last selected entity (session storage)
   - Keyboard navigation support

5. Integration Points
   - Connect to AppContext for state management
   - Use useMCPSchema hook for schema data
   - Use useSecurityFilter hook for filtering
   - Emit onEntityChange event to parent

6. Accessibility
   - Proper ARIA labels
   - Keyboard navigation (arrow keys, enter, escape)
   - Screen reader announcements
   - Focus management
   - High contrast mode support

Testing Scenarios:
- User with full access (all entities visible)
- User with limited access (subset of entities)
- User with no access (empty list)
- MCP server unavailable (fallback to Dataverse)
- Network error (retry mechanism)
- Large entity list (performance)

Deliverables:
- EntitySelector component with full implementation
- Security filtering utilities
- Unit tests for component and utilities
- Integration tests with mock data
- Storybook stories for different states
- Accessibility audit results
```

**Expected Output:**
- Functional entity selector
- Security-aware entity filtering
- Smooth user experience
- Comprehensive tests

---

## PROMPT 9: Build Query Builder Interface

**Objective:** Create the query builder UI for constructing filter conditions.

**Prompt:**
```
Implement the QueryBuilder component for building complex queries:

Component Structure:

1. QueryBuilder Main Component
   Location: /src/components/QueryBuilder/QueryBuilder.tsx
   Features:
   - Display condition groups
   - Add/remove condition rows
   - Toggle AND/OR logic
   - Add nested groups
   - Clear all conditions
   - Validate query before execution

2. ConditionRow Component
   Location: /src/components/QueryBuilder/ConditionRow.tsx
   Elements:
   - Attribute selector (dropdown)
   - Operator selector (dropdown)
   - Value input (dynamic based on attribute type)
   - Remove button
   - Validation indicators

3. ConditionGroup Component
   Location: /src/components/QueryBuilder/ConditionGroup.tsx
   Features:
   - Group header with AND/OR toggle
   - List of conditions
   - Add condition button
   - Add nested group button
   - Remove group button
   - Visual grouping (border/background)

4. Attribute Selector
   Requirements:
   - Show only attributes user can read (field security)
   - Display attribute display names
   - Group by data type
   - Search/filter functionality
   - Show attribute type icons
   - Disable secured attributes

5. Operator Selector
   Dynamic operators based on attribute type:
   - String: Equals, Not Equals, Contains, Begins With, Ends With, Does Not Contain
   - Number: Equals, Not Equals, Greater Than, Less Than, Greater or Equal, Less or Equal
   - DateTime: On, Before, After, Between, Last X Days, Next X Days, This Month, Last Month
   - Boolean: Equals (Yes/No)
   - Lookup: Equals, Not Equals, Contains Data, Does Not Contain Data
   - Picklist: Equals, Not Equals, In, Not In
   - All types: Is Null, Is Not Null

6. Value Input (Dynamic)
   Type-specific inputs:
   - String: Text input with autocomplete
   - Number: Number input with validation
   - DateTime: Date picker (Fluent UI DatePicker)
   - Boolean: Toggle or dropdown (Yes/No)
   - Lookup: Entity lookup dialog
   - Picklist: Dropdown with options
   - Multi-value: Chip input for 'In' operator

7. Query Validation
   Location: /src/utils/queryValidator.ts
   Validations:
   - At least one condition required
   - All conditions have valid values
   - Date ranges are valid
   - Numeric values are in range
   - Required fields are not null
   - No circular references in nested groups

8. Query State Management
   Use useQueryBuilder hook:
   - addCondition(groupId: string, condition: IQueryCondition): void
   - removeCondition(groupId: string, conditionId: string): void
   - updateCondition(groupId: string, conditionId: string, updates: Partial<IQueryCondition>): void
   - addGroup(parentGroupId: string): void
   - removeGroup(groupId: string): void
   - toggleGroupOperator(groupId: string): void
   - clearQuery(): void
   - validateQuery(): ValidationResult

9. User Experience
   - Smooth animations for add/remove
   - Inline validation with error messages
   - Tooltips for operators
   - Keyboard shortcuts (Ctrl+Enter to execute)
   - Undo/redo support (optional)
   - Query templates (optional)

10. Performance Optimization
    - Virtualize long condition lists
    - Debounce value inputs
    - Memoize expensive computations
    - Lazy load lookup options

Testing Requirements:
- Unit tests for all components
- Integration tests for query building
- Validation tests for all scenarios
- Accessibility tests
- Performance tests with large queries

Deliverables:
- Complete QueryBuilder component hierarchy
- All sub-components implemented
- Query validation utilities
- Comprehensive test suite
- Storybook stories for all states
- User documentation
```

**Expected Output:**
- Fully functional query builder
- Dynamic value inputs
- Validation and error handling
- Smooth user experience

---

## PROMPT 10: Implement FetchXML Generation

**Objective:** Build the FetchXML generator to convert query definitions to FetchXML.

**Prompt:**
```
Create a comprehensive FetchXML generation system:

1. FetchXML Builder Service
   Location: /src/services/fetchXmlBuilder.ts
   Main Function:
   - buildFetchXml(query: IQueryDefinition): string

   Features:
   - Generate valid FetchXML from IQueryDefinition
   - Handle complex filter conditions
   - Support nested condition groups
   - Generate proper XML structure
   - Escape special characters
   - Format for readability (optional)
   - Validate generated XML

2. XML Structure Generation
   Components to generate:
   - <fetch> root element with attributes (distinct, top, page, count)
   - <entity> element with name and attributes
   - <attribute> elements for selected columns
   - <filter> elements with type (and/or)
   - <condition> elements with attribute, operator, value
   - <order> elements for sorting
   - <link-entity> for related entities (Phase 3)

3. Operator Mapping
   Map IQueryCondition operators to FetchXML operators:
   - Equal → eq
   - NotEqual → ne
   - Contains → like (with wildcards)
   - BeginsWith → like (with trailing wildcard)
   - EndsWith → like (with leading wildcard)
   - GreaterThan → gt
   - LessThan → lt
   - GreaterOrEqual → ge
   - LessOrEqual → le
   - In → in
   - NotIn → not-in
   - Null → null
   - NotNull → not-null
   - Between → between (two values)

4. Value Formatting
   Type-specific formatting:
   - String: Escape XML entities (&, <, >, ", ')
   - Number: Format as string
   - DateTime: ISO 8601 format (YYYY-MM-DDTHH:mm:ss)
   - Boolean: 0 or 1
   - Lookup: GUID format
   - Picklist: Integer value
   - Multi-value: Comma-separated for 'in' operator

5. Special Operators
   Handle date operators:
   - Last X Days → last-x-days
   - Next X Days → next-x-days
   - This Month → this-month
   - Last Month → last-month
   - This Year → this-year
   - On or After → on-or-after
   - On or Before → on-or-before

6. Nested Groups
   Recursive filter generation:
   - Handle nested <filter> elements
   - Maintain proper AND/OR logic
   - Preserve group hierarchy
   - Validate nesting depth (max 3 levels)

7. XML Formatting
   Location: /src/utils/xmlFormatter.ts
   Functions:
   - formatXml(xml: string): string (pretty print)
   - minifyXml(xml: string): string (remove whitespace)
   - validateXml(xml: string): boolean
   - escapeXml(value: string): string

8. FetchXML Validation
   Location: /src/utils/fetchXmlValidator.ts
   Validations:
   - Valid XML structure
   - Required attributes present
   - Valid operator values
   - Valid entity/attribute names
   - No duplicate attributes
   - Proper nesting structure

9. Error Handling
   - Invalid query structure
   - Unsupported operators
   - Invalid attribute types
   - Missing required values
   - XML generation errors
   - Provide detailed error messages

10. Testing
    Test cases:
    - Simple single condition
    - Multiple conditions with AND
    - Multiple conditions with OR
    - Nested groups (AND within OR)
    - All operator types
    - All data types
    - Special characters in values
    - Date operators
    - Null checks
    - Large queries (100+ conditions)

Example Output:
```xml
<fetch distinct="false" top="50">
  <entity name="brcicls_client">
    <attribute name="brcicls_fname" />
    <attribute name="brcicls_lname" />
    <attribute name="emailaddress" />
    <filter type="and">
      <condition attribute="brcicls_fname" operator="like" value="%John%" />
      <filter type="or">
        <condition attribute="brcicls_city" operator="eq" value="Dallas" />
        <condition attribute="brcicls_city" operator="eq" value="Houston" />
      </filter>
    </filter>
    <order attribute="brcicls_lname" descending="false" />
  </entity>
</fetch>
```

Deliverables:
- Complete FetchXML builder service
- XML formatting utilities
- Validation functions
- Comprehensive test suite
- Example FetchXML outputs
- Documentation with examples
```

**Expected Output:**
- Robust FetchXML generation
- Support for complex queries
- Proper XML formatting
- Validation and error handling

---

## PROMPT 11: Create Results Grid Component

**Objective:** Build the results grid to display query results with sorting and pagination.

**Prompt:**
```
Implement the ResultsGrid component for displaying query results:

Component Requirements:

1. ResultsGrid Component
   Location: /src/components/ResultsGrid/ResultsGrid.tsx
   Features:
   - Display data in table format
   - Sortable columns
   - Pagination controls
   - Row selection (optional)
   - Export to Excel (optional)
   - Responsive design
   - Loading state
   - Empty state
   - Error state

2. Grid Layout
   Use Fluent UI DetailsList component:
   - Fixed header
   - Scrollable body
   - Resizable columns
   - Column reordering (optional)
   - Sticky first column (optional)
   - Zebra striping for rows

3. Column Configuration
   Dynamic columns based on query:
   - Generate columns from selected attributes
   - Display attribute display names as headers
   - Format values based on data type
   - Show icons for special types (lookup, picklist)
   - Tooltip for truncated values
   - Custom renderers for complex types

4. Data Formatting
   Location: /src/utils/dataFormatter.ts
   Type-specific formatting:
   - String: Display as-is, truncate long values
   - Number: Format with thousand separators
   - Decimal: Format with 2 decimal places
   - Money: Currency symbol + formatting
   - DateTime: Localized date/time format
   - Boolean: Yes/No or checkmark icon
   - Lookup: Display name (not GUID)
   - Picklist: Display label (not value)
   - Multi-select Picklist: Comma-separated labels

5. Sorting
   Features:
   - Click column header to sort
   - Toggle ascending/descending
   - Visual indicator (arrow icon)
   - Multi-column sort (Shift+Click, optional)
   - Remember sort state
   - Sort on client-side for small datasets
   - Sort on server-side for large datasets

6. Pagination
   Features:
   - Page size selector (25, 50, 100, 200)
   - Page navigation (First, Previous, Next, Last)
   - Page number input
   - Total record count
   - Current page indicator
   - Handle >5000 records (Dataverse limit)
   - Fetch next page automatically

7. Loading States
   - Skeleton loader during initial load
   - Spinner for page changes
   - Disable interactions while loading
   - Show progress for large datasets

8. Empty State
   - Friendly message when no results
   - Suggestions to modify query
   - Icon illustration
   - "Clear filters" button

9. Error State
   - Display error message
   - Retry button
   - Contact support link (optional)
   - Log error details

10. Performance Optimization
    - Virtualize rows for large datasets
    - Lazy load data as user scrolls
    - Debounce sort operations
    - Memoize formatted values
    - Use React.memo for row components

11. Accessibility
    - Keyboard navigation (arrow keys, tab)
    - Screen reader support
    - ARIA labels for all controls
    - Focus management
    - High contrast mode

12. Export Functionality (Optional)
    Location: /src/utils/exporter.ts
    Features:
    - Export to CSV
    - Export to Excel (XLSX)
    - Export current page or all results
    - Include column headers
    - Format values appropriately
    - Handle large exports (streaming)

Testing Requirements:
- Unit tests for component
- Tests for all data types
- Sorting tests
- Pagination tests
- Performance tests (10,000+ rows)
- Accessibility tests

Deliverables:
- Complete ResultsGrid component
- Data formatting utilities
- Export functionality
- Comprehensive tests
- Storybook stories
- Performance benchmarks
```

**Expected Output:**
- Professional results grid
- Proper data formatting
- Sorting and pagination
- Export capabilities

---

## PROMPT 12: Implement FetchXML Viewer and Export

**Objective:** Create the FetchXML viewer component with copy and download functionality.

**Prompt:**
```
Build the FetchXML viewer component for displaying and exporting queries:

Component Requirements:

1. FetchXmlViewer Component
   Location: /src/components/FetchXmlViewer/FetchXmlViewer.tsx
   Features:
   - Display formatted FetchXML
   - Syntax highlighting
   - Line numbers
   - Copy to clipboard button
   - Download as file button
   - Toggle between formatted/minified
   - Collapsible sections (optional)
   - Search within XML (optional)

2. Syntax Highlighting
   Use a lightweight syntax highlighter:
   - Highlight XML tags
   - Highlight attributes
   - Highlight values
   - Different colors for elements
   - Support for dark/light themes
   - Consider using: react-syntax-highlighter or prism-react-renderer

3. Code Display
   Features:
   - Monospace font
   - Proper indentation (2 or 4 spaces)
   - Line wrapping option
   - Scrollable container
   - Fixed height with scroll
   - Responsive width

4. Copy to Clipboard
   Location: /src/utils/clipboard.ts
   Implementation:
   - Use Clipboard API
   - Fallback for older browsers
   - Show success notification
   - Show error if copy fails
   - Copy formatted or minified (user choice)
   - Keyboard shortcut (Ctrl+C when focused)

5. Download Functionality
   Location: /src/utils/fileDownload.ts
   Features:
   - Generate .xml file
   - Proper filename (entity_name_query_YYYYMMDD.xml)
   - Include XML declaration
   - Proper encoding (UTF-8)
   - Trigger browser download
   - Show success notification

6. Format Toggle
   Features:
   - Switch between formatted and minified
   - Remember user preference
   - Update display immediately
   - Maintain scroll position

7. Validation Display
   Features:
   - Show validation status (valid/invalid)
   - Display validation errors
   - Highlight error locations
   - Suggest fixes

8. User Experience
   - Smooth transitions
   - Loading state while generating
   - Success/error notifications
   - Tooltips for buttons
   - Keyboard shortcuts
   - Accessibility support

9. Integration
   - Connect to query state
   - Auto-update when query changes
   - Debounce updates for performance
   - Show "No query" state

10. Advanced Features (Optional)
    - Edit FetchXML directly
    - Validate edited XML
    - Apply edited XML to query builder
    - Compare with previous version
    - Query history

Testing Requirements:
- Unit tests for component
- Copy functionality tests
- Download functionality tests
- Syntax highlighting tests
- Validation tests
- Cross-browser tests

Deliverables:
- Complete FetchXmlViewer component
- Clipboard utilities
- File download utilities
- Syntax highlighting setup
- Comprehensive tests
- User documentation
```

**Expected Output:**
- Professional FetchXML viewer
- Copy and download functionality
- Syntax highlighting
- User-friendly interface

---

## PROMPT 13: Implement Query Execution and Results Display

**Objective:** Connect query builder to Dataverse and display results.

**Prompt:**
```
Implement the query execution flow and results display:

1. Query Execution Service
   Location: /src/services/queryExecutor.ts
   Features:
   - Execute query via Dataverse Web API
   - Handle pagination automatically
   - Transform results to display format
   - Cache results for performance
   - Cancel in-flight requests
   - Retry on transient failures

2. Execution Flow
   Steps:
   1. Validate query (use queryValidator)
   2. Generate FetchXML (use fetchXmlBuilder)
   3. Execute via DataverseService
   4. Transform response data
   5. Update results state
   6. Handle errors gracefully

3. Result Transformation
   Location: /src/utils/resultTransformer.ts
   Functions:
   - transformResults(rawData: any[], metadata: IEntityMetadata): any[]
   - formatLookupValue(value: any): string
   - formatPicklistValue(value: number, options: IOptionSetValue[]): string
   - formatDateValue(value: string): string
   - formatMoneyValue(value: number): string

4. Pagination Handling
   Features:
   - Detect when more pages available
   - Fetch next page on demand
   - Merge pages seamlessly
   - Show loading indicator for next page
   - Handle Dataverse 5000 record limit
   - Use paging cookies properly

5. Error Handling
   Error types to handle:
   - Network errors (timeout, offline)
   - Authentication errors (token expired)
   - Authorization errors (no privilege)
   - Validation errors (invalid FetchXML)
   - Dataverse errors (entity not found, etc.)
   - Rate limiting (throttling)

   For each error:
   - Display user-friendly message
   - Provide actionable suggestions
   - Log technical details
   - Offer retry option

6. Loading States
   States to manage:
   - Initial query execution
   - Loading next page
   - Refreshing results
   - Exporting data
   - Background operations

7. Performance Optimization
   - Debounce query execution
   - Cancel previous requests
   - Cache results by query hash
   - Lazy load related data
   - Stream large result sets
   - Use Web Workers for heavy processing (optional)

8. Query Execution Button
   Location: /src/components/QueryExecutor.tsx
   Features:
   - "Run Query" button
   - Keyboard shortcut (Ctrl+Enter)
   - Disable when query invalid
   - Show loading spinner
   - Display record count
   - Show execution time
   - "Stop" button for long queries

9. Results Summary
   Display:
   - Total record count
   - Execution time
   - Query complexity indicator
   - Performance tips (if slow)
   - Refresh button
   - Clear results button

10. Integration Testing
    Test scenarios:
    - Simple query (single condition)
    - Complex query (multiple conditions, groups)
    - Large result set (>1000 records)
    - Paginated results (>5000 records)
    - Query with all data types
    - Query with lookups
    - Query with picklists
    - Error scenarios (no access, invalid entity)
    - Network failures
    - Concurrent queries

Deliverables:
- Query execution service
- Result transformation utilities
- Query executor component
- Error handling system
- Performance optimizations
- Integration tests
- User documentation
```

**Expected Output:**
- Complete query execution flow
- Proper error handling
- Performance optimization
- Seamless user experience

---

## PROMPT 14: Add Security Context Management

**Objective:** Implement comprehensive security context management and filtering.

**Prompt:**
```
Create a robust security context management system:

1. Security Context Service
   Location: /src/services/securityService.ts
   Features:
   - Load user's security context on init
   - Cache security context
   - Refresh on demand
   - Query user's security roles
   - Query field security profiles
   - Check entity privileges
   - Check attribute privileges

2. Security Context Loading
   Data to retrieve:
   - Current user ID
   - User's security roles (with privileges)
   - Business unit ID
   - Field security profiles
   - Team memberships (optional)
   - Position in hierarchy (optional)

3. Privilege Checking
   Location: /src/utils/privilegeChecker.ts
   Functions:
   - hasEntityPrivilege(entityName: string, privilegeType: PrivilegeType, depth: PrivilegeDepth): boolean
   - hasAttributePrivilege(entityName: string, attributeName: string): boolean
   - getEntityPrivilegeDepth(entityName: string, privilegeType: PrivilegeType): PrivilegeDepth
   - canReadEntity(entityName: string): boolean
   - canReadAttribute(entityName: string, attributeName: string): boolean

4. Entity Filtering
   Implementation:
   - Filter entity list by read privilege
   - Consider privilege depth
   - Handle system vs custom entities
   - Cache filtered lists
   - Update when security context changes

5. Attribute Filtering
   Implementation:
   - Filter attributes by field security
   - Check secured field access
   - Handle system fields (always visible)
   - Consider attribute metadata (isValidForRead)
   - Cache filtered lists per entity

6. Security UI Indicators
   Visual indicators:
   - Lock icon for secured fields
   - Tooltip explaining access restrictions
   - Disabled state for inaccessible items
   - Warning messages for limited access
   - "Request Access" link (optional)

7. Security Error Handling
   Scenarios:
   - User tries to query inaccessible entity
   - User tries to select secured field
   - Query returns privilege error
   - Field security changes during session

   Responses:
   - Clear error messages
   - Explain what access is needed
   - Suggest contacting administrator
   - Log security violations

8. Security Context Refresh
   Triggers:
   - Manual refresh button
   - After role assignment changes
   - On session timeout
   - Periodic refresh (every 30 minutes)

9. Security Caching
   Strategy:
   - Cache security context in memory
   - Cache privilege checks (with TTL)
   - Invalidate on refresh
   - Clear on logout
   - Don't persist sensitive data

10. Testing Security
    Test cases:
    - User with full access (System Administrator)
    - User with limited access (custom role)
    - User with no access (minimal role)
    - User with field security restrictions
    - Security context changes mid-session
    - Privilege escalation attempts
    - Cache invalidation

11. Security Audit Logging (Optional)
    Log events:
    - Security context loaded
    - Privilege checks performed
    - Access denied events
    - Security errors
    - Suspicious activity

Deliverables:
- Security context service
- Privilege checking utilities
- Entity/attribute filtering
- Security UI components
- Comprehensive tests
- Security documentation
```

**Expected Output:**
- Robust security system
- Proper privilege checking
- User-friendly security indicators
- Comprehensive testing

---

## Summary

These intermediate prompts implement:
1. ✅ Entity selector with security filtering
2. ✅ Query builder interface
3. ✅ FetchXML generation
4. ✅ Results grid with sorting/pagination
5. ✅ FetchXML viewer and export
6. ✅ Query execution flow
7. ✅ Security context management

**Next Steps:** After completing these intermediate prompts, proceed to the advanced prompt series for D365 Advanced Find feature parity.

---
*Intermediate Prompt Series for D365 Advanced Find Replica*