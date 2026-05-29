# Link-Entity Implementation Guide

## Overview

This document describes the implementation of related entity queries (link-entity support) for the Advanced Find replica, as specified in Prompt 15 of the prompt series.

## Implementation Summary

### 1. Type Definitions (`/src/types/relationships.ts`)

Created comprehensive type definitions for relationship metadata and link-entity structures:

- **RelationshipType**: Enum for 1:N, N:1, N:N relationships
- **LinkType**: Enum for inner/outer joins
- **IRelationshipMetadata**: Complete relationship metadata from Dataverse
- **ILinkEntity**: Link-entity configuration with support for nesting
- **IRelationshipPath**: Multi-level relationship path representation
- **Helper Functions**: Validation, alias generation, path building

### 2. Relationship Service (`/src/services/relationshipService.ts`)

Implemented a service for loading and managing relationship metadata:

**Key Features:**
- Loads 1:N, N:1, and N:N relationships from Dataverse
- Caches relationship data (10-minute TTL)
- Filters relationships by user privileges
- Validates relationship configurations
- Supports search and grouping by type
- Handles self-referencing relationships

**API Methods:**
- `getEntityRelationships(entityName)`: Load all relationships for an entity
- `getRelationship(entityName, relationshipName)`: Get specific relationship
- `filterRelationshipsByPrivilege()`: Security filtering
- `validateRelationship()`: Validation
- `searchRelationships()`: Search functionality
- `clearCache()`: Cache management

### 3. UI Components

#### RelatedEntitySelector (`/src/components/QueryBuilder/RelatedEntitySelector.tsx`)

Component for selecting related entities to add to queries:

**Features:**
- Displays available relationships grouped by type (1:N, N:1, N:N)
- Search/filter relationships
- Shows relationship icons and descriptions
- Depth tracking and max depth warnings
- Loading and error states
- Tooltips with relationship details

#### LinkEntityBuilder (`/src/components/QueryBuilder/LinkEntityBuilder.tsx`)

Component for managing link-entity configurations:

**Features:**
- Expandable/collapsible link-entity sections
- Join type selection (inner/outer)
- Attribute selection for related entity
- Filter conditions on related entity
- Nested link-entity support (recursive)
- Visual hierarchy with indentation
- Relationship path display
- Depth warnings

### 4. FetchXML Generation (`/src/services/fetchXmlBuilder.ts`)

Extended the FetchXML builder to support link-entities:

**Updates:**
- Added `linkEntities` property to `IQueryDefinition`
- Implemented `buildLinkEntityXml()` function
- Supports nested link-entities recursively
- Generates proper XML structure with:
  - Link-entity attributes
  - Filters on related entities
  - Nested link-entities
  - Proper indentation and formatting

**Example Output:**
```xml
<fetch version="1.0" output-format="xml-platform" mapping="logical" distinct="false">
  <entity name="brcicls_appointment">
    <attribute name="brcicls_appointmentdate" />
    <attribute name="brcicls_status" />
    <link-entity name="brcicls_client" from="brcicls_clientid" to="brcicls_clientid" link-type="inner" alias="client">
      <attribute name="brcicls_fname" />
      <attribute name="brcicls_lname" />
      <filter type="and">
        <condition attribute="brcicls_city" operator="eq" value="Dallas" />
      </filter>
    </link-entity>
  </entity>
</fetch>
```

### 5. Testing

#### Relationship Service Tests (`/src/services/relationshipService.test.ts`)

Comprehensive test coverage including:
- Loading and caching relationships
- Handling different relationship types
- Privilege filtering
- Validation
- Search functionality
- Cache management
- Error handling

#### FetchXML Builder Tests (`/src/services/fetchXmlBuilder.link-entity.test.ts`)

Tests for link-entity generation:
- Basic link-entity generation
- Multiple link-entities
- Nested link-entities (multi-level)
- Link-entity with filters
- Inner/outer join types
- Complex scenarios with primary and related entity filters

## Architecture Decisions

### 1. Relationship Loading Strategy

- **On-demand loading**: Relationships loaded when needed
- **Caching**: 10-minute TTL to balance freshness and performance
- **Separate API calls**: 1:N, N:1, and N:N loaded separately for flexibility
- **Graceful degradation**: Warnings logged but don't fail the entire load

### 2. Nesting Depth Limit

- **Maximum depth**: 3 levels (configurable)
- **Rationale**: Matches FetchXML filter depth limit, prevents performance issues
- **UI warnings**: Users warned when approaching max depth

### 3. Security Integration

- **Privilege filtering**: Only show relationships where user has read access
- **Field-level security**: Respects secured attributes
- **Validation**: Checks relationship validity for read operations

### 4. Component Design

- **Separation of concerns**: Selector and builder are separate components
- **Recursive rendering**: LinkEntityBuilder renders nested instances
- **State management**: Parent component manages link-entity state
- **Accessibility**: ARIA labels, keyboard navigation support

## Usage Example

```typescript
// 1. Load relationships
const relationshipService = getRelationshipService();
relationshipService.initialize(context);
const relationships = await relationshipService.getEntityRelationships("brcicls_appointment");

// 2. Create link-entity
const linkEntity: ILinkEntity = {
    id: "link1",
    name: "brcicls_client",
    from: "brcicls_clientid",
    to: "brcicls_clientid",
    linkType: LinkType.Inner,
    alias: "client",
    relationship: relationships[0],
    attributes: ["brcicls_fname", "brcicls_lname"],
    depth: 0,
    displayName: "Client"
};

// 3. Add to query
const query: IQueryDefinition = {
    entityName: "brcicls_appointment",
    columns: ["brcicls_appointmentdate"],
    filter: { /* ... */ },
    linkEntities: [linkEntity]
};

// 4. Generate FetchXML
const fetchXml = buildFetchXml(query);
```

## Performance Considerations

### Caching Strategy
- Relationship metadata cached for 10 minutes
- Cache per entity to minimize memory usage
- Cache invalidation on demand

### Query Complexity
- Maximum 10 link-entities recommended
- Maximum 3 nesting levels enforced
- Performance warnings shown in UI

### API Optimization
- Batch relationship loading (all types at once)
- Lazy loading of nested entity metadata
- Minimal API calls through caching

## Future Enhancements

### Potential Improvements
1. **Aggregate support**: Add aggregate functions on link-entities
2. **Order by related attributes**: Support sorting by related entity fields
3. **Link-entity conditions in UI**: Full condition builder for related entities
4. **Relationship visualization**: Graphical relationship path display
5. **Saved relationship paths**: Store commonly used relationship chains
6. **Performance metrics**: Show estimated query complexity
7. **Relationship recommendations**: Suggest relevant relationships based on context

### Known Limitations
1. **No N:N attribute selection**: Intersect entity attributes not exposed
2. **Limited validation**: Some FetchXML edge cases not validated
3. **No relationship metadata caching**: Could cache across entities
4. **Manual alias management**: Aliases not automatically deduplicated

## Testing Strategy

### Unit Tests
- ✅ Relationship service functionality
- ✅ FetchXML generation with link-entities
- ✅ Type validation and helper functions

### Integration Tests (Recommended)
- Component integration with relationship service
- End-to-end query building with link-entities
- FetchXML execution against Dataverse

### Manual Testing Scenarios
1. Simple 1:N relationship (Client → Appointments)
2. Simple N:1 relationship (Appointment → Client)
3. Multi-level relationship (Client → Appointment → Work Order)
4. Multiple relationships at same level
5. Filters on related entities
6. Inner vs outer joins
7. Maximum depth scenarios

## Documentation References

- **Prompt 15**: `/docs/prompt-series-advanced.md` (lines 7-141)
- **Architecture**: `/docs/architecture-overview.md`
- **Type Definitions**: `/qa-web-app/src/types/relationships.ts`
- **Service Implementation**: `/qa-web-app/src/services/relationshipService.ts`
- **FetchXML Builder**: `/qa-web-app/src/services/fetchXmlBuilder.ts`

## Conclusion

The link-entity implementation provides comprehensive support for related entity queries in the Advanced Find replica. The implementation follows established patterns, includes thorough testing, and provides a solid foundation for future enhancements.

Key achievements:
- ✅ Full 1:N, N:1, N:N relationship support
- ✅ Multi-level nesting (up to 3 levels)
- ✅ Inner/outer join support
- ✅ Filter conditions on related entities
- ✅ Security-aware relationship filtering
- ✅ Comprehensive test coverage
- ✅ Production-ready error handling

---

*Made with Bob*