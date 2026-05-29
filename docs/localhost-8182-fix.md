# Localhost 8182 Error and Freeze Fix

## Problem Description

When running the application on localhost:8182 (PCF test harness), the application:
1. Displayed an error message "Operator Equal requires a value for name"
2. Got stuck on "Initializing Advanced Find services..." with a spinner
3. Never finished loading

## Root Causes

The issues occurred due to multiple problems:

1. **Wrong Service Used in useDataverse**: The application was using the real `DataverseService` instead of the `MockDataverseService` when running locally
2. **Wrong Service Used in securityService**: The `SecurityService` was also hardcoded to use the real `dataverseService`, causing it to hang when trying to load security context
3. **PCF Test Harness Limitation**: The PCF test harness on localhost:8182 doesn't fully support the `retrieveMultipleRecords` Web API method
4. **Configuration Ignored**: Although `config.dev.ts` had `useMocks: true`, both hooks were hardcoded to always use the real services
5. **Empty Default Values**: Default query conditions were created with empty values, triggering validation errors

## Solution

### 1. Fixed useDataverse Hook

Modified [`useDataverse.ts`](../qa-web-app/src/hooks/useDataverse.ts) to respect the `appConfig.useMocks` setting:

**Changes Made:**
- Import Mock Service: Added import for `mockDataverseService` and `appConfig`
- Service Selection: Added logic to select between mock and real service based on config
- Conditional Initialization: Only initialize real `dataverseService` when not using mocks
- Updated All Methods: Modified `executeQuery`, `getEntityMetadata`, and `getUserSecurityContext` to use the selected service
- Fixed Dependencies: Added `service` to dependency arrays to prevent stale closures

### 2. Fixed securityService

Modified [`securityService.ts`](../qa-web-app/src/services/securityService.ts) to also respect the mock configuration:

**Changes Made:**
- Import Mock Service: Added import for `mockDataverseService` and `appConfig`
- Service Selection in getSecurityContext: Select between mock and real service based on config
- Conditional Initialization: Only initialize real `dataverseService` when not using mocks

This was the **critical fix** that resolved the freeze - the security service was hanging while trying to call the real Dataverse API.

### 3. Fixed Default Query Values

Modified [`useQueryBuilder.ts`](../qa-web-app/src/hooks/useQueryBuilder.ts) and [`QueryBuilder.tsx`](../qa-web-app/src/components/QueryBuilder.tsx):

**Changes Made:**
- Changed default condition value from `""` (empty string) to `"Sample Value"`
- This prevents the validation error "Operator Equal requires a value for name" from appearing on initial load

## How It Works Now

- **Development Mode** (`localhost:8182`): Uses `MockDataverseService` which returns sample data without calling the PCF Web API
- **Production Mode** (Dynamics 365): Uses real `DataverseService` which calls the actual Dataverse Web API

## Testing

To verify the fix works:

1. Run `npm run start` or `npm run dev` from the `qa-web-app` directory
2. Open browser to `localhost:8182`
3. The application should now load without errors and display sample data
4. You can interact with the UI using the mock data

## Configuration

The behavior is controlled by [`config.dev.ts`](../qa-web-app/src/config/config.dev.ts):

```typescript
export const devConfig = {
    environment: "development",
    useMocks: true,  // ← Controls whether to use mock services
    mcpServerUrl: "mock://mcp",
    requestTimeoutMs: 5000,
    enablePerformanceMonitoring: true
};
```

## Summary of All Changes

| File | Change | Reason |
|------|--------|--------|
| `useDataverse.ts` | Use mock service when `useMocks: true` | Prevent PCF Web API calls in test harness |
| `securityService.ts` | Use mock service when `useMocks: true` | **Critical**: Prevent hanging on security context load |
| `useQueryBuilder.ts` | Default value = "Sample Value" | Prevent validation errors on load |
| `QueryBuilder.tsx` | Default value = "Sample Value" | Prevent validation errors on load |

## Related Files

- [`qa-web-app/src/hooks/useDataverse.ts`](../qa-web-app/src/hooks/useDataverse.ts) - Modified to use mock service
- [`qa-web-app/src/services/securityService.ts`](../qa-web-app/src/services/securityService.ts) - **Critical fix**: Modified to use mock service
- [`qa-web-app/src/hooks/useQueryBuilder.ts`](../qa-web-app/src/hooks/useQueryBuilder.ts) - Fixed default values
- [`qa-web-app/src/components/QueryBuilder.tsx`](../qa-web-app/src/components/QueryBuilder.tsx) - Fixed default values
- [`qa-web-app/src/config/config.dev.ts`](../qa-web-app/src/config/config.dev.ts) - Development configuration
- [`qa-web-app/src/mocks/mockDataverseService.ts`](../qa-web-app/src/mocks/mockDataverseService.ts) - Mock service implementation
- [`qa-web-app/src/services/dataverseService.ts`](../qa-web-app/src/services/dataverseService.ts) - Real service implementation

## Additional Notes

- The mock service provides sample data for `account` and `contact` entities
- The mock service simulates delays and can inject errors for testing
- When deployed to Dynamics 365, the production config automatically uses the real service