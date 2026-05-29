# Quick Start: Running in Mock Mode

## TL;DR

To run the application locally without any external connections:

1. Ensure `qa-web-app/src/config/config.dev.ts` has `useMocks: true`
2. Run `npm run start` from `qa-web-app/` directory
3. Open browser to `localhost:8182`
4. Application loads instantly with mock data

## What Gets Simulated

✅ **Dataverse Web API** - No connection to Dynamics 365  
✅ **MCP Server** - No external schema server  
✅ **Security Context** - Mock user with predefined roles  
✅ **Entity Metadata** - 5 business entities with full attributes  
✅ **Query Execution** - Returns mock records with simulated delay  

## Mock Data Available

### Entities (5)
- **Clients** (2 records)
- **Appointments** (2 records)
- **Pros** (1 record)
- **Work Orders** (1 record)
- **Payments** (1 record)

### Mock User
- **User ID**: `user-dev-001`
- **Roles**: Operations Admin, Field Coordinator
- **Privileges**: Read access to all entities

## Switching Between Modes

### Enable Mock Mode (Development)
```typescript
// qa-web-app/src/config/config.dev.ts
export const devConfig = {
    useMocks: true,  // ← Set to true
    // ...
};
```

### Enable Live Mode (Production)
```typescript
// qa-web-app/src/config/config.prod.ts
export const prodConfig = {
    useMocks: false,  // ← Set to false
    // ...
};
```

## Verification

### Mock Mode is Active When:
- ✅ App loads in <100ms
- ✅ No network requests in browser DevTools
- ✅ Entities: clients, appointments, pros, workorders, payments
- ✅ "MCP Connected: No" shown in UI

### Live Mode is Active When:
- ✅ App takes 500-2000ms to load
- ✅ Network requests visible in browser DevTools
- ✅ Entities from actual Dataverse environment
- ✅ "MCP Connected: Yes" (if MCP configured)

## Troubleshooting

### App Stuck Loading?
**Check**: `config.dev.ts` has `useMocks: true`

### No Entities Showing?
**Check**: Browser console for errors, verify `mockEntities` import

### Validation Errors on Load?
**Fixed**: Default values now set to "Sample Value"

## Files to Modify

### Add More Mock Data
Edit: `qa-web-app/src/mocks/mockData.ts`

### Change Mock Behavior
Edit: `qa-web-app/src/mocks/mockDataverseService.ts`

### Adjust Delays
```typescript
// In mockData.ts
export const mockScenarioFlags = {
    mcpDelayMs: 250,        // ← MCP delay
    dataverseDelayMs: 150,  // ← Dataverse delay
    // ...
};
```

## Next Steps

1. **Explore UI**: Try building queries with different entities
2. **Test Features**: Save queries, view history, export FetchXML
3. **Add Data**: Extend `mockData.ts` with more records
4. **Test Errors**: Use `setScenario({ forceError: true })` in tests

## Documentation

- Full details: [`docs/mock-setup-and-optimizations.md`](./mock-setup-and-optimizations.md)
- Localhost fix: [`docs/localhost-8182-fix.md`](./localhost-8182-fix.md)
- Architecture: [`docs/architecture-overview.md`](./architecture-overview.md)