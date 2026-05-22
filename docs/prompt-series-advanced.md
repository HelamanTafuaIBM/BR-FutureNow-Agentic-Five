# Prompt Series: Advanced - D365 Advanced Find Feature Parity

This document contains prompts for implementing advanced features to achieve full D365 Advanced Find functionality.

---

## PROMPT 15: Implement Related Entity Queries (Link-Entity)

**Objective:** Add support for querying related entities using link-entity in FetchXML.

**Prompt:**
```
Implement related entity query functionality (joins) for the Advanced Find replica:

1. Related Entity Selector
   Location: /src/components/QueryBuilder/RelatedEntitySelector.tsx
   Features:
   - Show available relationships for selected entity
   - Display relationship type (1:N, N:1, N:N)
   - Show related entity display name
   - Support multi-level relationships (up to 3 levels)
   - Visual hierarchy for nested relationships
   - Search/filter relationships

2. Relationship Metadata
   Location: /src/types/relationships.ts
   Interfaces:
   - IRelationshipMetadata
     * relationshipName: string
     * relatedEntity: string
     * relationshipType: '1:N' | 'N:1' | 'N:N'
     * referencingAttribute: string
     * referencedAttribute: string
     * intersectEntity?: string (for N:N)
   
   - ILinkEntity
     * name: string (related entity name)
     * from: string (attribute in related entity)
     * to: string (attribute in primary entity)
     * linkType: 'inner' | 'outer'
     * alias: string
     * filters: IQueryGroup
     * linkEntities?: ILinkEntity[] (nested)

3. Relationship Loading
   Location: /src/services/relationshipService.ts
   Features:
   - Load relationships from Dataverse metadata
   - Cache relationship data
   - Filter by user privileges
   - Support for custom relationships
   - Handle self-referencing relationships

4. Link-Entity UI Component
   Location: /src/components/QueryBuilder/LinkEntityBuilder.tsx
   Features:
   - Add related entity button
   - Select relationship dropdown
   - Choose join type (inner/outer)
   - Add conditions on related entity
   - Visual indicator of relationship path
   - Remove related entity
   - Expand/collapse related entity section

5. FetchXML Link-Entity Generation
   Update: /src/services/fetchXmlBuilder.ts
   Add support for:
   - <link-entity> elements
   - Nested link-entities (up to 3 levels)
   - Link-entity attributes
   - Link-entity filters
   - Link-entity ordering
   - Proper alias generation

Example FetchXML with link-entity:
```xml
<fetch>
  <entity name="brcicls_appointment">
    <attribute name="brcicls_appointmentdate" />
    <attribute name="brcicls_status" />
    <link-entity name="brcicls_client" from="brcicls_clientid" to="brcicls_clientid" alias="client">
      <attribute name="brcicls_fname" />
      <attribute name="brcicls_lname" />
      <filter type="and">
        <condition attribute="brcicls_city" operator="eq" value="Dallas" />
      </filter>
    </link-entity>
    <link-entity name="brcicls_pro" from="brcicls_proid" to="brcicls_proid" alias="pro">
      <attribute name="brcicls_proname" />
    </link-entity>
  </entity>
</fetch>
```

6. Related Entity Conditions
   Features:
   - Add conditions on related entity attributes
   - Show related entity attributes in dropdown
   - Prefix with relationship name for clarity
   - Support all operators on related attributes
   - Validate related entity access

7. Join Type Selection
   Options:
   - Inner Join (default): Only records with matching related records
   - Left Outer Join: All primary records, even without related records
   - Explain difference with tooltips
   - Visual indicator of join type

8. Multi-Level Relationships
   Support:
   - Primary → Related → Related (3 levels max)
   - Visual tree structure
   - Breadcrumb navigation
   - Collapse/expand levels
   - Clear relationship path

9. Performance Considerations
   - Warn about performance impact of multiple joins
   - Suggest indexes if available
   - Limit number of link-entities (max 10)
   - Show estimated complexity

10. Testing
    Test scenarios:
    - Simple 1:N relationship (Client → Appointments)
    - Simple N:1 relationship (Appointment → Client)
    - N:N relationship (if applicable)
    - Multi-level (Client → Appointment → WorkOrder)
    - Multiple related entities at same level
    - Conditions on related entities
    - Sorting by related entity attribute

Deliverables:
- Related entity selector component
- Link-entity builder component
- Relationship service
- Updated FetchXML builder
- Comprehensive tests
- User documentation with examples
```

**Expected Output:**
- Full link-entity support
- Multi-level relationships
- Join type selection
- Related entity filtering

---

## PROMPT 16: Add Aggregate Functions Support

**Objective:** Implement aggregate queries (count, sum, avg, min, max) in FetchXML.

**Prompt:**
```
Add aggregate function support to the Advanced Find replica:

1. Aggregate Query Interface
   Location: /src/types/aggregates.ts
   Interfaces:
   - IAggregateExpression
     * attribute: string
     * aggregateType: AggregateType
     * alias: string
     * distinct?: boolean
   
   - AggregateType enum:
     * Count, CountColumn, Sum, Avg, Min, Max

   - IGroupBy
     * attribute: string
     * alias: string
     * dateGrouping?: DateGrouping

   - DateGrouping enum:
     * Day, Week, Month, Quarter, Year

2. Aggregate Builder UI
   Location: /src/components/QueryBuilder/AggregateBuilder.tsx
   Features:
   - Toggle between detail and aggregate mode
   - Select aggregate function
   - Select attribute to aggregate
   - Add multiple aggregates
   - Group by selector
   - Date grouping options
   - Alias input for each aggregate

3. Aggregate Function Selector
   Functions available:
   - Count: Count all records
   - Count (Column): Count non-null values in column
   - Sum: Sum numeric values
   - Average: Average of numeric values
   - Min: Minimum value
   - Max: Maximum value

4. Group By Functionality
   Features:
   - Select attributes to group by
   - Multiple group by attributes
   - Date grouping (day, week, month, year)
   - Show grouped results
   - Sort by aggregate or group

5. FetchXML Aggregate Generation
   Update: /src/services/fetchXmlBuilder.ts
   Add support for:
   - aggregate="true" attribute on <fetch>
   - <attribute> with aggregate and alias
   - groupby="true" on grouping attributes
   - dategrouping attribute for dates

Example Aggregate FetchXML:
```xml
<fetch aggregate="true">
  <entity name="brcicls_appointment">
    <attribute name="brcicls_clientid" groupby="true" alias="client" />
    <attribute name="brcicls_appointmentid" aggregate="count" alias="appointment_count" />
    <attribute name="brcicls_totalcost" aggregate="sum" alias="total_revenue" />
    <attribute name="brcicls_appointmentdate" groupby="true" dategrouping="month" alias="month" />
    <order alias="total_revenue" descending="true" />
  </entity>
</fetch>
```

6. Aggregate Results Display
   Update: /src/components/ResultsGrid/ResultsGrid.tsx
   Features:
   - Display aggregate results
   - Format aggregate values
   - Show group labels
   - Sort by aggregate columns
   - Export aggregate results
   - Chart visualization (optional)

7. Aggregate Validation
   Location: /src/utils/aggregateValidator.ts
   Validations:
   - At least one aggregate or group by required
   - Aggregate functions on appropriate types
   - Sum/Avg only on numeric fields
   - Min/Max on comparable types
   - Group by on valid attributes

8. Common Aggregate Queries
   Provide templates:
   - Count records by status
   - Sum revenue by month
   - Average order value by customer
   - Top 10 customers by revenue
   - Records created per day

9. Performance Optimization
   - Warn about large aggregations
   - Suggest filtering before aggregating
   - Cache aggregate results
   - Show execution time

10. Testing
    Test scenarios:
    - Simple count
    - Count with group by
    - Sum with group by
    - Multiple aggregates
    - Date grouping (month, year)
    - Aggregate with filters
    - Aggregate on related entities
    - Large dataset aggregation

Deliverables:
- Aggregate builder component
- Updated FetchXML builder
- Aggregate validation
- Results display for aggregates
- Query templates
- Comprehensive tests
```

**Expected Output:**
- Full aggregate support
- Group by functionality
- Date grouping
- Aggregate result display

---

## PROMPT 17: Implement Advanced Date Operators

**Objective:** Add all D365 date operators (Last X Days, This Month, Fiscal Year, etc.).

**Prompt:**
```
Implement comprehensive date operator support:

1. Date Operator Types
   Location: /src/types/dateOperators.ts
   Operators to support:
   - Absolute: On, Before, After, Between, On or Before, On or After
   - Relative: Last X Hours, Last X Days, Last X Weeks, Last X Months, Last X Years
   - Relative: Next X Hours, Next X Days, Next X Weeks, Next X Months, Next X Years
   - Period: Today, Yesterday, Tomorrow
   - Period: This Week, Last Week, Next Week
   - Period: This Month, Last Month, Next Month
   - Period: This Year, Last Year, Next Year
   - Period: This Fiscal Year, Last Fiscal Year, Next Fiscal Year
   - Period: This Fiscal Period, Last Fiscal Period, Next Fiscal Period
   - Advanced: Older Than X Days, Older Than X Months, Older Than X Years
   - Advanced: In Fiscal Year, In Fiscal Period, In or Before Fiscal Period, In or After Fiscal Period

2. Date Operator Selector
   Location: /src/components/QueryBuilder/DateOperatorSelector.tsx
   Features:
   - Categorized operator list (Absolute, Relative, Period, Fiscal)
   - Search/filter operators
   - Tooltips with examples
   - Dynamic value input based on operator
   - Date picker for absolute dates
   - Number input for relative operators

3. Date Value Input Component
   Location: /src/components/QueryBuilder/DateValueInput.tsx
   Dynamic inputs:
   - Date picker for absolute dates
   - Number input for "Last X Days" type
   - No input for "Today", "This Month" type
   - Two date pickers for "Between"
   - Fiscal year/period selector for fiscal operators

4. FetchXML Date Operator Mapping
   Update: /src/services/fetchXmlBuilder.ts
   Map to FetchXML operators:
   - On → on
   - Before → lt
   - After → gt
   - Between → between (two values)
   - Last X Days → last-x-days
   - Next X Days → next-x-days
   - This Month → this-month
   - Last Month → last-month
   - This Year → this-year
   - This Fiscal Year → this-fiscal-year
   - Older Than X Days → olderthan-x-days
   - In Fiscal Year → in-fiscal-year

5. Fiscal Calendar Support
   Location: /src/services/fiscalCalendarService.ts
   Features:
   - Load organization's fiscal calendar settings
   - Calculate fiscal year start/end
   - Calculate fiscal period boundaries
   - Support for custom fiscal calendars
   - Cache fiscal calendar data

6. Date Formatting and Display
   Location: /src/utils/dateFormatter.ts
   Functions:
   - formatDateForDisplay(date: Date): string
   - formatDateForFetchXml(date: Date): string
   - parseDateFromFetchXml(dateString: string): Date
   - getRelativeDateDescription(operator: string, value?: number): string

7. Date Operator Examples
   Provide examples for each operator:
   - "Last 7 Days" → Records from past week
   - "This Month" → Records in current calendar month
   - "This Fiscal Year" → Records in current fiscal year
   - "Between" → Records between two dates
   - Show example results in UI

8. Date Validation
   Location: /src/utils/dateValidator.ts
   Validations:
   - Valid date format
   - Start date before end date (for Between)
   - Positive numbers for relative operators
   - Valid fiscal year/period
   - Date within reasonable range

9. Timezone Handling
   Considerations:
   - Use user's timezone for display
   - Convert to UTC for FetchXML
   - Handle daylight saving time
   - Show timezone in UI
   - Respect organization timezone settings

10. Testing
    Test scenarios:
    - All absolute operators
    - All relative operators (X = 1, 7, 30, 365)
    - All period operators
    - All fiscal operators
    - Between with various ranges
    - Timezone conversions
    - Fiscal calendar edge cases
    - Date validation

Deliverables:
- Complete date operator support
- Date value input components
- Fiscal calendar service
- Date formatting utilities
- Comprehensive tests
- User documentation with examples
```

**Expected Output:**
- All D365 date operators
- Fiscal calendar support
- Proper timezone handling
- User-friendly date inputs

---

## PROMPT 18: Add Saved Queries and Query Templates

**Objective:** Implement functionality to save, load, and share queries.

**Prompt:**
```
Add saved query functionality to the Advanced Find replica:

1. Saved Query Interface
   Location: /src/types/savedQuery.ts
   Interfaces:
   - ISavedQuery
     * id: string
     * name: string
     * description?: string
     * entityName: string
     * query: IQueryDefinition
     * fetchXml: string
     * createdBy: string
     * createdOn: Date
     * modifiedBy: string
     * modifiedOn: Date
     * isPublic: boolean
     * isTemplate: boolean
     * category?: string

2. Save Query Dialog
   Location: /src/components/SavedQueries/SaveQueryDialog.tsx
   Features:
   - Query name input (required)
   - Description textarea
   - Category selector
   - Public/Private toggle
   - Mark as template checkbox
   - Save button
   - Cancel button
   - Validation

3. Load Query Dialog
   Location: /src/components/SavedQueries/LoadQueryDialog.tsx
   Features:
   - List of saved queries
   - Filter by entity
   - Filter by category
   - Search by name
   - Show query details on hover
   - Load button
   - Delete button (for own queries)
   - Share button (for public queries)

4. Query Storage Service
   Location: /src/services/queryStorageService.ts
   Methods:
   - saveQuery(query: ISavedQuery): Promise<string>
   - loadQuery(id: string): Promise<ISavedQuery>
   - listQueries(entityName?: string): Promise<ISavedQuery[]>
   - deleteQuery(id: string): Promise<void>
   - updateQuery(id: string, updates: Partial<ISavedQuery>): Promise<void>
   - shareQuery(id: string, userIds: string[]): Promise<void>

   Storage options:
   - Dataverse custom entity (recommended)
   - Browser local storage (fallback)
   - User settings entity

5. Query Templates
   Pre-built templates:
   - "Active Clients" (Clients with status = Active)
   - "Appointments This Week" (Appointments in current week)
   - "Overdue Work Orders" (Work Orders past due date)
   - "Top 10 Clients by Revenue" (Aggregate query)
   - "Recent Payments" (Payments in last 30 days)

   Template features:
   - Parameterized values (user can customize)
   - Category tags
   - Usage instructions
   - Example results

6. Query Categories
   Suggested categories:
   - Sales
   - Service
   - Marketing
   - Finance
   - Operations
   - Reports
   - Custom

7. Query Sharing
   Features:
   - Share with specific users
   - Share with teams
   - Share with business units
   - Public queries (all users)
   - Permission levels (view only, can edit)

8. Query History
   Location: /src/components/SavedQueries/QueryHistory.tsx
   Features:
   - List of recently executed queries
   - Re-run previous query
   - Save from history
   - Clear history
   - Limit to last 20 queries

9. Query Import/Export
   Location: /src/utils/queryImportExport.ts
   Features:
   - Export query as JSON file
   - Import query from JSON file
   - Export multiple queries
   - Validate imported queries
   - Handle version compatibility

10. UI Integration
    Add to main interface:
    - "Save Query" button in toolbar
    - "Load Query" button in toolbar
    - "Query Templates" dropdown
    - Recent queries dropdown
    - Quick access to favorites

11. Query Validation on Load
    Checks:
    - Entity still exists
    - Attributes still exist
    - User has access to entity
    - User has access to attributes
    - Relationships still valid
    - Show warnings for issues

12. Testing
    Test scenarios:
    - Save new query
    - Load saved query
    - Update existing query
    - Delete query
    - Share query with user
    - Load template
    - Import/export query
    - Query with deleted entity
    - Query with deleted attribute
    - Permission checks

Deliverables:
- Save/Load query dialogs
- Query storage service
- Query templates
- Import/export functionality
- Comprehensive tests
- User documentation
```

**Expected Output:**
- Save and load queries
- Query templates
- Sharing functionality
- Import/export capability

---

## PROMPT 19: Implement Advanced Filtering Features

**Objective:** Add advanced filtering capabilities like wildcards, regex, and complex conditions.

**Prompt:**
```
Implement advanced filtering features for power users:

1. Wildcard Support
   Location: /src/utils/wildcardHandler.ts
   Features:
   - Support * (any characters)
   - Support ? (single character)
   - Escape special characters
   - Convert to FetchXML like operator
   - Show wildcard examples in UI

2. Pattern Matching
   Operators:
   - Matches Pattern (regex-like)
   - Does Not Match Pattern
   - Validate pattern syntax
   - Show pattern examples
   - Test pattern against sample data

3. Multi-Value Conditions
   Enhanced "In" operator:
   - Paste comma-separated values
   - Import from file (CSV, TXT)
   - Bulk value input dialog
   - Validate value types
   - Show value count
   - Support up to 1000 values

4. Null Handling
   Operators:
   - Is Null
   - Is Not Null
   - Contains Data (for lookups)
   - Does Not Contain Data (for lookups)
   - Clear visual indicators

5. Case Sensitivity
   Features:
   - Toggle case-sensitive search
   - Apply to string comparisons
   - Show indicator in UI
   - Remember user preference

6. Condition Duplication
   Features:
   - Duplicate condition button
   - Duplicate entire group
   - Modify duplicated condition
   - Keyboard shortcut (Ctrl+D)

7. Condition Reordering
   Features:
   - Drag and drop conditions
   - Move up/down buttons
   - Reorder groups
   - Visual feedback during drag

8. Bulk Condition Operations
   Features:
   - Select multiple conditions
   - Delete selected
   - Move selected to new group
   - Change operator for selected
   - Enable/disable conditions

9. Condition Comments
   Features:
   - Add notes to conditions
   - Explain business logic
   - Show in tooltip
   - Include in saved queries
   - Optional in FetchXML export

10. Advanced Value Inputs
    Type-specific enhancements:
    - String: Autocomplete from existing values
    - Number: Range slider option
    - Date: Calendar with presets
    - Lookup: Quick search dialog
    - Picklist: Multi-select for "In"

11. Condition Validation
    Enhanced validation:
    - Real-time validation
    - Show validation errors inline
    - Suggest corrections
    - Validate against schema
    - Check for logical conflicts

12. Performance Hints
    Features:
    - Warn about slow conditions
    - Suggest indexes
    - Recommend query optimization
    - Show estimated impact
    - Best practices tips

13. Testing
    Test scenarios:
    - Wildcard patterns (*, ?)
    - Multi-value In operator (100+ values)
    - Null checks on all field types
    - Case-sensitive vs insensitive
    - Condition duplication
    - Drag and drop reordering
    - Bulk operations
    - Complex nested conditions

Deliverables:
- Wildcard handler
- Multi-value input component
- Condition duplication
- Drag and drop reordering
- Bulk operations
- Comprehensive tests
```

**Expected Output:**
- Advanced filtering options
- Wildcard and pattern support
- Multi-value conditions
- Enhanced user experience

---

## PROMPT 20: Add Query Performance Optimization

**Objective:** Implement query optimization features and performance monitoring.

**Prompt:**
```
Add query performance optimization and monitoring:

1. Query Analyzer
   Location: /src/services/queryAnalyzer.ts
   Features:
   - Analyze query complexity
   - Estimate execution time
   - Identify performance issues
   - Suggest optimizations
   - Calculate query score (0-100)

2. Performance Metrics
   Track and display:
   - Query execution time
   - Record count
   - Data transferred
   - API calls made
   - Cache hit rate
   - Complexity score

3. Query Optimization Suggestions
   Analyze and suggest:
   - Add indexes on filtered attributes
   - Reduce number of columns selected
   - Limit result set with top
   - Use more specific filters
   - Avoid wildcard at start of string
   - Reduce number of link-entities
   - Use aggregate instead of detail query

4. Query Execution Plan
   Location: /src/components/Performance/ExecutionPlan.tsx
   Display:
   - Query steps breakdown
   - Time per step
   - Records processed per step
   - Bottlenecks highlighted
   - Visual timeline

5. Performance Dashboard
   Location: /src/components/Performance/PerformanceDashboard.tsx
   Show:
   - Recent query performance
   - Average execution time
   - Slowest queries
   - Most used queries
   - Performance trends
   - Optimization opportunities

6. Query Caching
   Location: /src/services/queryCacheService.ts
   Features:
   - Cache query results
   - Cache metadata
   - Cache security context
   - Configurable TTL
   - Cache invalidation
   - Cache size management
   - Show cache status in UI

7. Pagination Optimization
   Features:
   - Lazy load results
   - Virtual scrolling for large datasets
   - Prefetch next page
   - Cancel unnecessary requests
   - Show loading progress

8. Index Recommendations
   Location: /src/services/indexRecommendationService.ts
   Features:
   - Analyze frequently filtered attributes
   - Suggest index creation
   - Show index impact estimate
   - Generate index creation script
   - Track index usage

9. Query Throttling
   Features:
   - Limit concurrent queries
   - Queue queries if needed
   - Show queue status
   - Cancel queued queries
   - Priority queue for user actions

10. Performance Alerts
    Alert when:
    - Query takes >10 seconds
    - Result set >10,000 records
    - Multiple link-entities (>5)
    - No filters on large entity
    - Wildcard at start of string
    - Aggregate on large dataset

11. Performance Testing
    Location: /src/utils/performanceTester.ts
    Features:
    - Benchmark queries
    - Compare query variations
    - Test with different data volumes
    - Generate performance report
    - Export results

12. Monitoring and Logging
    Log:
    - All query executions
    - Execution times
    - Errors and failures
    - User actions
    - Performance metrics
    - Send to analytics (optional)

13. Testing
    Test scenarios:
    - Simple query performance
    - Complex query with joins
    - Large result set (10,000+ records)
    - Aggregate query performance
    - Cached vs uncached
    - Concurrent queries
    - Query optimization suggestions
    - Cache invalidation

Deliverables:
- Query analyzer service
- Performance dashboard
- Query caching system
- Index recommendations
- Performance monitoring
- Comprehensive tests
```

**Expected Output:**
- Query performance analysis
- Optimization suggestions
- Performance monitoring
- Caching system

---

## PROMPT 21: Implement Export and Reporting Features

**Objective:** Add comprehensive export capabilities and report generation.

**Prompt:**
```
Implement advanced export and reporting features:

1. Export Formats
   Support:
   - Excel (XLSX) - formatted with headers
   - CSV - with configurable delimiter
   - JSON - structured data
   - XML - with schema
   - PDF - formatted report (optional)
   - FetchXML - query definition

2. Excel Export Service
   Location: /src/services/excelExportService.ts
   Features:
   - Create workbook with SheetJS or ExcelJS
   - Format headers (bold, background color)
   - Auto-size columns
   - Format data types (dates, numbers, currency)
   - Add filters to header row
   - Freeze header row
   - Multiple sheets (data + summary)
   - Include query details sheet

3. CSV Export Service
   Location: /src/services/csvExportService.ts
   Features:
   - Configurable delimiter (comma, semicolon, tab)
   - Quote strings with special characters
   - Handle line breaks in data
   - UTF-8 encoding with BOM
   - Include/exclude headers option

4. Export Options Dialog
   Location: /src/components/Export/ExportOptionsDialog.tsx
   Options:
   - Select format
   - Choose columns to export
   - Reorder columns
   - Export current page or all results
   - Include/exclude headers
   - Date format selection
   - Number format selection
   - File name template

5. Large Dataset Export
   Features:
   - Stream data for large exports
   - Show progress bar
   - Cancel export option
   - Chunk data (1000 records at a time)
   - Handle >5000 record limit
   - Background export for very large datasets

6. Report Templates
   Location: /src/components/Export/ReportTemplates.tsx
   Pre-built templates:
   - Summary Report (with aggregates)
   - Detailed List
   - Grouped Report
   - Comparison Report
   - Trend Analysis
   - Custom template builder

7. Report Formatting
   Features:
   - Add report title
   - Add report description
   - Include query criteria
   - Add execution date/time
   - Add user name
   - Add page numbers
   - Add company logo (optional)

8. Scheduled Exports
   Location: /src/services/scheduledExportService.ts
   Features:
   - Schedule recurring exports
   - Email export results
   - Save to SharePoint/OneDrive
   - Configure schedule (daily, weekly, monthly)
   - Manage scheduled exports

9. Export History
   Location: /src/components/Export/ExportHistory.tsx
   Features:
   - List of recent exports
   - Download previous exports
   - Re-run export
   - Delete old exports
   - Export metadata (date, size, format)

10. Data Transformation
    Location: /src/utils/dataTransformer.ts
    Features:
    - Transform lookup values to names
    - Transform picklist values to labels
    - Format dates consistently
    - Format numbers with locale
    - Handle null values
    - Custom transformations

11. Export Validation
    Validations:
    - Check export size limits
    - Validate file name
    - Check user permissions
    - Verify data access
    - Handle export errors gracefully

12. Testing
    Test scenarios:
    - Export to all formats
    - Export small dataset (<100 records)
    - Export large dataset (>5000 records)
    - Export with all data types
    - Export with special characters
    - Export with null values
    - Export with lookups
    - Export with aggregates
    - Cancel export mid-process
    - Export error handling

Deliverables:
- Export services for all formats
- Export options dialog
- Report templates
- Large dataset handling
- Comprehensive tests
- User documentation
```

**Expected Output:**
- Multi-format export
- Report generation
- Large dataset handling
- Professional formatting

---

## PROMPT 22: Add Accessibility and Internationalization

**Objective:** Ensure WCAG 2.1 AA compliance and multi-language support.

**Prompt:**
```
Implement comprehensive accessibility and internationalization:

1. Accessibility Audit
   Location: /docs/accessibility-audit.md
   Audit:
   - WCAG 2.1 AA compliance
   - Keyboard navigation
   - Screen reader support
   - Color contrast
   - Focus management
   - ARIA labels
   - Error handling

2. Keyboard Navigation
   Implement:
   - Tab order for all interactive elements
   - Arrow keys for dropdowns and lists
   - Enter to activate buttons
   - Escape to close dialogs
   - Ctrl+Enter to execute query
   - Ctrl+S to save query
   - Ctrl+O to open query
   - Keyboard shortcuts help (Ctrl+?)

3. Screen Reader Support
   Features:
   - ARIA labels for all controls
   - ARIA live regions for dynamic content
   - ARIA descriptions for complex controls
   - Announce state changes
   - Announce errors
   - Announce loading states
   - Announce results count

4. Focus Management
   Features:
   - Visible focus indicators
   - Focus trap in dialogs
   - Return focus after dialog close
   - Skip to main content link
   - Focus on first error
   - Logical focus order

5. Color and Contrast
   Features:
   - WCAG AA contrast ratios (4.5:1 for text)
   - Don't rely on color alone
   - High contrast mode support
   - Colorblind-friendly palette
   - Dark mode support
   - Respect system preferences

6. Internationalization (i18n)
   Location: /src/i18n/
   Setup:
   - Use react-i18next or similar
   - Extract all strings to resource files
   - Support multiple languages
   - RTL language support
   - Date/time localization
   - Number formatting
   - Currency formatting

7. Language Resources
   Location: /src/i18n/locales/
   Languages to support:
   - English (en-US) - default
   - Spanish (es-ES)
   - French (fr-FR)
   - German (de-DE)
   - Japanese (ja-JP)
   - Add more as needed

8. Translation Keys
   Organize by feature:
   - common.json (buttons, labels, messages)
   - entitySelector.json
   - queryBuilder.json
   - results.json
   - errors.json
   - validation.json

9. Localization Service
   Location: /src/services/localizationService.ts
   Features:
   - Load user's language preference
   - Fallback to browser language
   - Fallback to English
   - Change language at runtime
   - Format dates per locale
   - Format numbers per locale
   - Format currency per locale

10. Accessibility Testing
    Tools:
    - axe DevTools
    - WAVE browser extension
    - Lighthouse accessibility audit
    - Screen reader testing (NVDA, JAWS)
    - Keyboard-only testing
    - Color contrast checker

11. Accessibility Documentation
    Location: /docs/accessibility.md
    Document:
    - Keyboard shortcuts
    - Screen reader instructions
    - Known issues
    - Workarounds
    - Accessibility statement
    - Contact for issues

12. Testing
    Test scenarios:
    - Navigate entire app with keyboard only
    - Use with screen reader (NVDA/JAWS)
    - Test in high contrast mode
    - Test with 200% zoom
    - Test with different languages
    - Test RTL languages
    - Test date/number formatting
    - Test with colorblind simulation

Deliverables:
- WCAG 2.1 AA compliant UI
- Full keyboard navigation
- Screen reader support
- Multi-language support
- Localization service
- Accessibility documentation
- Comprehensive tests
```

**Expected Output:**
- WCAG 2.1 AA compliance
- Full keyboard support
- Multi-language support
- Accessible to all users

---

## Summary

These advanced prompts implement:
1. ✅ Related entity queries (link-entity)
2. ✅ Aggregate functions
3. ✅ Advanced date operators
4. ✅ Saved queries and templates
5. ✅ Advanced filtering features
6. ✅ Query performance optimization
7. ✅ Export and reporting
8. ✅ Accessibility and i18n

**Next Steps:** After completing these advanced prompts, proceed to deployment and packaging documentation.

---
*Advanced Prompt Series for D365 Advanced Find Replica*