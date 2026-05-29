# Mock Security Configuration Guide

## Overview

When running the application locally in mock mode, you can configure the security context to test different user scenarios without connecting to Dataverse.

## Configuration File

**Location**: `qa-web-app/src/config/mockSecurityConfig.ts`

This file controls:
- Which entities the mock user can access
- Which fields are secured
- What security roles the user has
- Field security profiles

## Quick Configuration

### 1. Entity Access

Control which entities the mock user can read:

```typescript
export const mockUserEntityAccess = {
    clients: true,        // ✅ User can access
    appointments: true,   // ✅ User can access
    pros: true,          // ✅ User can access
    workorders: true,    // ✅ User can access
    payments: false      // ❌ User CANNOT access (test restricted scenario)
};
```

### 2. Field Security

Control which fields require field security profiles:

```typescript
export const mockSecuredFields = {
    brcicls_actualprice: true,  // Secured
    brcicls_amountpaid: true,   // Secured
    brcicls_balance: true,      // Secured
    brcicls_amountdue: false    // NOT secured (test scenario)
};
```

### 3. Security Roles

The mock user has these roles by default:
- **Operations Admin**: Full access to all enabled entities
- **Field Coordinator**: Access to clients, appointments, pros, workorders (no payments)

You can modify `mockSecurityRoles` to add/remove roles.

## Testing Scenarios

### Scenario 1: Full Access

```typescript
import { securityPresets } from './config/mockSecurityConfig';

// In your test or component
const fullAccessContext = securityPresets.fullAccess();
security.setSecurityContext(fullAccessContext);
```

**Result**: User can access all entities and fields

### Scenario 2: Read-Only Access

```typescript
const readOnlyContext = securityPresets.readOnly();
security.setSecurityContext(readOnlyContext);
```

**Result**: User can read all entities but no field security restrictions

### Scenario 3: Limited Access

```typescript
const limitedContext = securityPresets.limitedAccess();
security.setSecurityContext(limitedContext);
```

**Result**: User can only access clients and appointments

### Scenario 4: No Access

```typescript
const noAccessContext = securityPresets.noAccess();
security.setSecurityContext(noAccessContext);
```

**Result**: User has no entity access (tests error scenarios)

## Custom Configuration

### Add a New Role

```typescript
export const mockSecurityRoles: ISecurityRole[] = [
    // ... existing roles ...
    {
        roleId: "role-custom",
        roleName: "Custom Role",
        privileges: [
            {
                privilegeId: "clients-read",
                privilegeName: "clients",
                privilegeType: PrivilegeType.Read,
                depth: PrivilegeDepth.Global
            }
        ]
    }
];
```

### Add a New Field Security Profile

```typescript
export const mockFieldSecurityProfiles: IFieldSecurityProfile[] = [
    // ... existing profiles ...
    {
        profileId: "fsp-custom",
        profileName: "Custom Secure Fields",
        securedAttributes: ["custom_field1", "custom_field2"]
    }
];
```

## How It Works

### In Mock Mode

1. Application loads with `useMocks: true`
2. `getMockSecurityContext()` is called
3. Returns configured security context
4. No network calls to Dataverse
5. Security filtering uses mock context

### In Live Mode

1. Application loads with `useMocks: false`
2. Connects to Dataverse
3. Loads actual user's security context
4. Security filtering uses real context

## Testing Different Users

### Test as Admin

```typescript
// In mockSecurityConfig.ts
export const mockUserEntityAccess = {
    clients: true,
    appointments: true,
    pros: true,
    workorders: true,
    payments: true  // Admin has access to payments
};
```

### Test as Limited User

```typescript
// In mockSecurityConfig.ts
export const mockUserEntityAccess = {
    clients: true,
    appointments: true,
    pros: false,      // Limited user cannot see pros
    workorders: false, // Limited user cannot see workorders
    payments: false    // Limited user cannot see payments
};
```

### Test Field Security

```typescript
// In mockSecurityConfig.ts
export const mockSecuredFields = {
    brcicls_actualprice: true,  // User needs field security profile
    brcicls_amountpaid: true,
    brcicls_balance: true,
    brcicls_amountdue: true
};

// User WITHOUT field security profile won't see these fields
// User WITH "Finance Sensitive Fields" profile WILL see them
```

## Verification

### Check Current Security Context

Open browser console and run:

```javascript
// Get the security context from React DevTools or add console.log
console.log(security.securityContext);
```

### Expected Output (Mock Mode):

```json
{
  "userId": "user-dev-001",
  "businessUnitId": "business-unit-dev",
  "roles": [
    {
      "roleId": "role-operations-admin",
      "roleName": "Operations Admin",
      "privileges": [...]
    }
  ],
  "fieldSecurityProfiles": [...]
}
```

## Troubleshooting

### Issue: All Entities Showing (Even Restricted Ones)

**Cause**: Security filtering not applied

**Solution**: Verify `mockUserEntityAccess` is configured correctly and security context is set

### Issue: No Entities Showing

**Cause**: All entities set to `false` in `mockUserEntityAccess`

**Solution**: Set at least one entity to `true`

### Issue: Secured Fields Still Visible

**Cause**: Field security profile includes the secured fields

**Solution**: Remove fields from `mockFieldSecurityProfiles` or set to `false` in `mockSecuredFields`

## Best Practices

1. **Test Multiple Scenarios**: Use presets to quickly switch between scenarios
2. **Document Changes**: Comment why you changed access levels
3. **Reset After Testing**: Return to default configuration after testing
4. **Use Presets**: Leverage `securityPresets` for common scenarios
5. **Version Control**: Commit default configuration, ignore local test changes

## Example: Testing a New Feature

```typescript
// 1. Configure for your test scenario
export const mockUserEntityAccess = {
    clients: true,
    appointments: true,
    pros: true,
    workorders: false,  // Testing without workorder access
    payments: false
};

// 2. Run application
npm run start

// 3. Verify behavior
// - Workorders should not appear in entity selector
// - Queries cannot be built for workorders
// - Error handling works correctly

// 4. Reset configuration
export const mockUserEntityAccess = {
    clients: true,
    appointments: true,
    pros: true,
    workorders: true,  // Restored
    payments: true
};
```

## Advanced: Dynamic Configuration

For automated testing, you can programmatically set security context:

```typescript
import { securityPresets } from './config/mockSecurityConfig';

// In your test
beforeEach(() => {
    const testContext = securityPresets.limitedAccess();
    security.setSecurityContext(testContext);
});

afterEach(() => {
    const defaultContext = getMockSecurityContext();
    security.setSecurityContext(defaultContext);
});
```

---

**Last Updated**: 2026-05-22  
**Version**: 1.0  
**Related**: `mockSecurityConfig.ts`, `useSecurityFilter.ts`, `AdvancedFindControl.tsx`