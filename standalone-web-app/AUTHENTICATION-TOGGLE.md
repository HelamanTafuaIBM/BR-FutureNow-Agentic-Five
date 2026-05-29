# Authentication Toggle Guide

## Current Status: Authentication Disabled

The Microsoft sign-in functionality is currently **disabled** but preserved in the codebase for future use.

## What Was Changed

In [`standalone-web-app/src/main.tsx`](src/main.tsx):

1. **Imports commented out** (lines 21-23):
   - `initializeMsal`, `signIn`, `signOut`, `isAuthenticated`, `getUserInfo`
   - `isAuthConfigured`

2. **State variables commented out** (lines 529-530):
   - `authInitialized`
   - `userInfo`

3. **MSAL initialization commented out** (lines 546-568):
   - The `useEffect` that initializes MSAL on mount

4. **App loading simplified** (lines 596-598):
   - Now loads immediately without waiting for auth initialization

5. **Sign-in handlers commented out** (lines 603-635):
   - `handleSignIn`
   - `handleSignOut`

6. **UI elements updated**:
   - Sign In/Sign Out buttons hidden (lines 733-748)
   - Auth warning message replaced with info message (lines 756-763)
   - User info display removed from header (lines 722-728)

## How to Re-Enable Authentication

To restore Microsoft sign-in functionality:

1. **Uncomment imports** in `main.tsx` (lines 21-23):
```typescript
import { initializeMsal, signIn, signOut, isAuthenticated, getUserInfo } from "./services/authService";
import { isAuthConfigured } from "./config/authConfig";
```

2. **Uncomment state variables** (lines 529-530):
```typescript
const [authInitialized, setAuthInitialized] = React.useState(false);
const [userInfo, setUserInfo] = React.useState<{ username: string; name: string; email: string } | null>(null);
```

3. **Uncomment MSAL initialization** (lines 546-568):
```typescript
React.useEffect(() => {
    const initAuth = async () => {
        // ... full initialization code
    };
    void initAuth();
}, []);
```

4. **Update app loading** (lines 596-598):
```typescript
React.useEffect(() => {
    if (authInitialized) {
        void loadApp();
    }
}, [authInitialized, loadApp]);
```

5. **Uncomment sign-in handlers** (lines 603-635):
```typescript
const handleSignIn = React.useCallback(async () => {
    // ... full handler code
}, [loadApp]);

const handleSignOut = React.useCallback(async () => {
    // ... full handler code
}, [loadApp]);
```

6. **Restore UI elements**:
   - Uncomment Sign In/Sign Out buttons (lines 733-748)
   - Restore auth warning message (lines 756-763)
   - Restore user info display (lines 722-728)

7. **Configure environment**:
   - Create `.env` file with Azure AD credentials:
```env
VITE_DYNAMICS_URL=https://your-org.api.crm.dynamics.com
VITE_AZURE_CLIENT_ID=your-client-id
VITE_AZURE_TENANT_ID=your-tenant-id
VITE_REDIRECT_URI=http://localhost:5173
```

## Current Behavior

With authentication disabled:
- ✅ App loads immediately without auth checks
- ✅ Uses mock data with 500 records per entity
- ✅ No sign-in required
- ✅ Info banner shows "Running in Mock Data Mode"
- ✅ All query building and execution works normally

## Authentication Files (Preserved)

These files remain unchanged and ready for use:
- [`src/services/authService.ts`](src/services/authService.ts) - MSAL authentication service
- [`src/config/authConfig.ts`](src/config/authConfig.ts) - Azure AD configuration
- [`src/api/dataverseApi.ts`](src/api/dataverseApi.ts) - Dataverse API with auth

## Made with Bob