# Troubleshooting Localhost Issues

## Issue: Stuck on "Loading control..."

### Symptoms
- Browser shows "Loading control..." message
- Control never renders
- No errors in console

### Cause
The PCF test harness is using a cached version of the control and hasn't picked up your latest changes.

### Solution

**Option 1: Hard Refresh (Recommended)**
1. Press `Ctrl + Shift + R` (Windows/Linux) or `Cmd + Shift + R` (Mac)
2. This forces the browser to reload all assets

**Option 2: Clear Cache and Restart**
1. Stop the dev server (`Ctrl + C` in terminal)
2. Clear browser cache:
   - Chrome: `Ctrl + Shift + Delete` → Clear cached images and files
   - Edge: `Ctrl + Shift + Delete` → Cached images and files
3. Rebuild: `npm run build` in `qa-web-app/` directory
4. Restart: `npm run start` in `qa-web-app/` directory
5. Open browser to `localhost:8182`

**Option 3: Incognito/Private Window**
1. Open an incognito/private browser window
2. Navigate to `localhost:8182`
3. This bypasses all caching

**Option 4: Different Port**
1. Stop the dev server
2. Edit `package.json` to use a different port
3. Restart server
4. Navigate to new port

## Issue: Application Freezes After Loading

### Symptoms
- Control loads but shows spinner
- "Initializing Advanced Find services..." message
- Never completes

### Cause
Service trying to connect even in mock mode

### Solution

1. **Verify Mock Mode is Enabled**
   ```typescript
   // Check qa-web-app/src/config/config.dev.ts
   export const devConfig = {
       useMocks: true,  // ← Must be true
       // ...
   };
   ```

2. **Check Browser Console**
   - Press `F12` to open DevTools
   - Look for errors in Console tab
   - Look for network requests in Network tab
   - In mock mode, there should be NO network requests

3. **Verify Build**
   ```bash
   cd qa-web-app
   npm run build
   ```
   - Should complete without errors
   - Check for TypeScript errors

## Issue: Validation Errors on Load

### Symptoms
- "Operator Equal requires a value for name" error
- Red error banner

### Cause
Default query values are empty

### Solution
Already fixed in latest code. If you see this:

1. **Verify Latest Code**
   ```typescript
   // In useQueryBuilder.ts, should be:
   value: "Sample Value"  // NOT ""
   ```

2. **Rebuild**
   ```bash
   cd qa-web-app
   npm run build
   npm run start
   ```

## Issue: No Entities Showing

### Symptoms
- Entity dropdown is empty
- No data to query

### Cause
Mock entities not loading or security filtering all entities

### Solution

1. **Check Mock Security Config**
   ```typescript
   // In mockSecurityConfig.ts
   export const mockUserEntityAccess = {
       clients: true,      // At least one must be true
       appointments: true,
       // ...
   };
   ```

2. **Check Browser Console**
   - Look for import errors
   - Verify `mockEntities` is defined

3. **Verify Mock Data**
   ```typescript
   // In mockData.ts
   export const mockEntities: IEntityMetadata[] = [
       // Should have 5 entities
   ];
   ```

## Issue: TypeScript Compilation Errors

### Symptoms
- Build fails
- Red squiggly lines in VS Code
- Type errors in terminal

### Solution

1. **Check for Missing Imports**
   ```typescript
   // Common missing imports:
   import { AttributeType } from "../types";
   import { appConfig } from "../config/config";
   ```

2. **Verify Type Definitions**
   ```bash
   cd qa-web-app
   npm run refreshTypes
   ```

3. **Clean and Rebuild**
   ```bash
   npm run clean
   npm run build
   ```

## Issue: "Cannot find module" Errors

### Symptoms
- Import errors
- Module not found

### Solution

1. **Check File Paths**
   - Verify relative paths are correct
   - Use forward slashes `/` not backslashes `\`

2. **Check File Extensions**
   - TypeScript files should be `.ts` or `.tsx`
   - Don't include extension in imports

3. **Verify tsconfig.json**
   ```json
   {
       "include": [
           "AdvancedFind/**/*",
           "src/**/*"
       ]
   }
   ```

## Issue: Mock Data Not Showing

### Symptoms
- Queries return empty results
- No records in grid

### Solution

1. **Check Mock Data Structure**
   ```typescript
   // In mockData.ts
   export const mockResultsByEntity: Record<string, Record<string, unknown>[]> = {
       clients: [/* records */],
       appointments: [/* records */],
       // ...
   };
   ```

2. **Verify Entity Names Match**
   - Entity logical names must match exactly
   - Case-sensitive: `clients` not `Clients`

3. **Check Query Execution**
   - Open browser console
   - Look for `[MCP]` or service logs
   - Verify mock service is being used

## Quick Diagnostic Checklist

Run through this checklist to diagnose issues:

- [ ] `config.dev.ts` has `useMocks: true`
- [ ] Build completes without errors (`npm run build`)
- [ ] Browser console shows no errors
- [ ] Network tab shows no requests (in mock mode)
- [ ] `mockEntities` has 5 entities
- [ ] `mockUserEntityAccess` has at least one `true` value
- [ ] Hard refresh performed (`Ctrl + Shift + R`)
- [ ] Using latest code (no uncommitted changes)

## Getting Help

If issues persist:

1. **Check Documentation**
   - [`QUICK-START-MOCK-MODE.md`](./QUICK-START-MOCK-MODE.md)
   - [`mock-setup-and-optimizations.md`](./mock-setup-and-optimizations.md)
   - [`MOCK-SECURITY-CONFIGURATION.md`](./MOCK-SECURITY-CONFIGURATION.md)

2. **Check Browser Console**
   - Press `F12`
   - Look for errors (red text)
   - Look for warnings (yellow text)
   - Copy error messages

3. **Check Terminal Output**
   - Look for build errors
   - Look for runtime errors
   - Copy error messages

4. **Verify Environment**
   - Node version: `node --version` (should be 14+)
   - NPM version: `npm --version` (should be 6+)
   - TypeScript version: Check `package.json`

---

**Last Updated**: 2026-05-22  
**Version**: 1.0