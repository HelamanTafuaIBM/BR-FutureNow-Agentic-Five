# Advanced Find Standalone Web App

A standalone React web application for building and executing Dynamics 365/Dataverse queries with Microsoft authentication support.

## Features

- **Microsoft Authentication**: Uses MSAL (Microsoft Authentication Library) for secure login with your Dynamics 365 credentials
- **Mock Mode**: Runs with sample data when authentication is not configured
- **Real Dataverse Connection**: Connects to your Dynamics 365 environment when authenticated
- **Query Builder**: Visual interface for building complex FetchXML queries
- **Results Display**: View query results in a formatted table

## Architecture

- Browser-based React SPA built with Vite
- MSAL for Azure AD authentication
- Direct connection to Dataverse Web API
- Mock data fallback for development
- TypeScript for type safety

## Authentication Setup

### Prerequisites

Before you can connect to Dynamics 365, you need:

1. **Azure AD App Registration** - Register an application in Azure Active Directory
2. **Dynamics 365 Environment** - Access to a Dynamics 365/Dataverse environment
3. **Permissions** - Appropriate permissions in both Azure AD and Dynamics 365

### Step 1: Register an Azure AD Application

1. Go to [Azure Portal](https://portal.azure.com) or [Microsoft Entra admin center](https://entra.microsoft.com)
2. Navigate to **Azure Active Directory** (or **Microsoft Entra ID**) > **App registrations**
3. Click **New registration**
4. Configure the app:
   - **Name**: `Advanced Find Standalone` (or your preferred name)
   - **Supported account types**:
     - **Single tenant**: "Accounts in this organizational directory only" (most common for internal apps)
     - **Multitenant**: "Accounts in any organizational directory" (if users from multiple organizations need access)
   - **Redirect URI**:
     - Platform: **Single-page application (SPA)**
     - URI: `http://localhost:4173` (for local development)
     - **Important**: Must be HTTPS in production (e.g., `https://yourapp.com`)
5. Click **Register**
6. **Note the Application (client) ID** - you'll need this for your `.env` file

### Step 2: Configure API Permissions

1. In your app registration, go to **API permissions**
2. Click **Add a permission**
3. Select **Dynamics CRM** (or **Common Data Service**)
   - If you don't see it, select **APIs my organization uses** and search for "Dynamics" or "Common Data Service"
4. Select **Delegated permissions**
5. Check **user_impersonation** (allows the app to access Dynamics 365 on behalf of the signed-in user)
6. Click **Add permissions**
7. **Grant admin consent** (requires admin privileges)
   - Click **Grant admin consent for [Your Organization]**
   - This allows all users in your organization to use the app without individual consent

**Note**: The `user_impersonation` permission is equivalent to the article's "CRM API scopes" and allows your app to call the Dynamics 365 Web API using the OAuth token.

### Step 3: Configure Authentication Settings

1. In your app registration, go to **Authentication**
2. Under **Single-page application**, ensure `http://localhost:4173` is listed
   - For production, add your production URL (must be HTTPS): `https://yourapp.com`
3. Under **Implicit grant and hybrid flows**, enable:
   - ✅ **Access tokens** (used for API calls)
   - ✅ **ID tokens** (used for user identity)
4. **Advanced settings** (optional):
   - **Allow public client flows**: No (not needed for SPA)
   - **Supported account types**: Should match what you selected in Step 1
5. Click **Save**

**Security Note**: Always use HTTPS for production redirect URIs. HTTP is only acceptable for localhost development.

### Step 4: Get Your Configuration Values

From your app registration **Overview** page, copy these values:
- **Application (client) ID** (e.g., `12345678-1234-1234-1234-123456789012`)
- **Directory (tenant) ID** (e.g., `87654321-4321-4321-4321-210987654321`)
  - Or use `common` for multitenant apps
  - Or use `organizations` to allow any organizational account

**Note**: You do NOT need a client secret for single-page applications (SPAs). MSAL uses PKCE (Proof Key for Code Exchange) for secure authentication without secrets.

### Step 5: Create Environment Configuration

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and fill in your values:
   ```env
   VITE_DYNAMICS_URL=https://yourorg.crm.dynamics.com
   VITE_AZURE_CLIENT_ID=your-client-id-here
   VITE_AZURE_TENANT_ID=your-tenant-id-here
   VITE_REDIRECT_URI=http://localhost:4173
   ```

3. Replace:
   - `yourorg.crm.dynamics.com` with your Dynamics 365 URL
   - `your-client-id-here` with your Application (client) ID
   - `your-tenant-id-here` with your Directory (tenant) ID

### Step 6: Install Dependencies and Run

```bash
npm install
npm start
```

The app will open in your browser. Click **Sign In to Dynamics** to authenticate.

## Quick Start (Mock Mode)

### Option 1: Double-Click Launcher (Easiest)

**Windows:**
- Double-click [`launch.bat`](./launch.bat) to start the application
- The app will automatically build, start the server, and open in your browser

**Linux/macOS:**
- Make the script executable: `chmod +x launch.sh`
- Run: `./launch.sh`

### Option 2: NPM Scripts

```bash
cd standalone-web-app
npm install
npm start
```

Or use the `launch` alias:
```bash
npm run launch
```

### Option 3: Manual Development Mode

```bash
cd standalone-web-app
npm install
npm run dev
```

## Available Scripts

- **`npm start`** or **`npm run launch`** - Build and launch the app in production mode with auto-open browser
- **`npm run dev`** - Start development server (manual browser navigation required)
- **`npm run build`** - Build the application for production
- **`npm run preview`** - Preview the production build

## Launcher Files

- **`launcher.js`** - Node.js script that handles build, server start, and browser launch
- **`launch.bat`** - Windows batch file for double-click execution
- **`launch.cmd`** - Windows command file (alternative)
- **`launch.sh`** - Linux/macOS shell script

## Project Structure

```
standalone-web-app/
├── src/
│   ├── api/
│   │   ├── dataverseApi.ts      # Real Dataverse API client
│   │   ├── mockApi.ts            # Mock data API
│   │   └── server.ts             # Unified API (switches between mock/real)
│   ├── config/
│   │   └── authConfig.ts         # MSAL and Dataverse configuration
│   ├── services/
│   │   └── authService.ts        # Authentication service (login/logout/tokens)
│   ├── main.tsx                  # Main application component
│   ├── types.ts                  # TypeScript type definitions
│   ├── mockData.ts               # Sample data for mock mode
│   ├── queryUtils.ts             # Query building utilities
│   └── vite-env.d.ts            # Vite environment types
├── .env.example                  # Example environment configuration
├── .gitignore                    # Git ignore rules
├── package.json                  # Dependencies and scripts
├── tsconfig.json                 # TypeScript configuration
├── vite.config.ts               # Vite build configuration
└── README.md                     # This file
```

## How It Works

### Authentication Flow

1. **App Initialization**: MSAL is initialized on app load
2. **Check Configuration**: App checks if Azure AD credentials are configured
3. **Mock vs Real Mode**:
   - **No config**: Runs in mock mode with sample data
   - **Configured but not signed in**: Shows "Sign In to Dynamics" button
   - **Signed in**: Uses real Dataverse API with authenticated requests
4. **User Clicks "Sign In"**:
   - MSAL opens Microsoft login popup (or redirect)
   - User authenticates with their Microsoft credentials
   - Microsoft redirects back with authorization code
   - MSAL exchanges code for access token (using PKCE for security)
5. **Token Management**: MSAL handles token acquisition and refresh automatically
6. **API Calls**: All Dataverse requests include the Bearer token in headers

### Why MSAL Instead of Manual OAuth Links?

Some articles suggest creating manual OAuth links like:
```html
<a href="https://login.microsoftonline.com/{tenant}/oauth2/v2.0/authorize?...">
  Sign in with Microsoft
</a>
```

**We use MSAL SDK instead because it provides:**

✅ **Better Security**:
- Automatic PKCE (Proof Key for Code Exchange) implementation
- State parameter validation to prevent CSRF attacks
- Secure token storage with encryption
- Protection against token replay attacks

✅ **Automatic Token Management**:
- Silent token refresh before expiration
- Handles token caching efficiently
- Manages multiple accounts
- Automatic retry logic for network failures

✅ **Better User Experience**:
- Popup or redirect flow options
- Single Sign-On (SSO) support
- Remember me functionality
- Seamless token renewal without user interaction

✅ **Microsoft Recommended**:
- Official Microsoft library
- Regular security updates
- Follows OAuth 2.0 and OpenID Connect best practices
- Maintained by Microsoft Identity team

✅ **Less Code to Maintain**:
- No need to manually handle OAuth flow
- No need to implement token refresh logic
- No need to manage token storage
- Automatic handling of edge cases

**The manual OAuth link approach is outdated and error-prone.** MSAL is the modern, secure, and recommended way to implement Microsoft authentication.

### Security

- Tokens are stored in browser session storage (cleared on browser close)
- `.env` file is gitignored to prevent credential exposure
- Uses Microsoft's official MSAL library for secure authentication
- Follows OAuth 2.0 and OpenID Connect standards

## Troubleshooting

### "Authentication not configured" Warning

**Cause**: No `.env` file or missing configuration values

**Solution**: Follow the Authentication Setup steps above

### "Sign in failed" Error

**Possible causes**:
1. **Incorrect Client ID or Tenant ID**: Verify values in `.env` match Azure AD
2. **Missing API Permissions**: Ensure Dynamics CRM permissions are granted
3. **Wrong Redirect URI**: Must match exactly what's configured in Azure AD
4. **Popup Blocked**: Allow popups for localhost in your browser

### "Failed to fetch schema" Error

**Possible causes**:
1. **Wrong Dynamics URL**: Verify `VITE_DYNAMICS_URL` in `.env`
2. **No Permissions**: User needs read access to Dynamics 365 entities
3. **Network Issues**: Check if you can access the Dynamics URL in browser

### Changes to .env Not Taking Effect

**Solution**: Restart the development server after changing `.env`:
```bash
# Stop the server (Ctrl+C)
npm start
```

## Development Notes

- The app runs on port **4173** by default (Vite preview mode)
- Hot reload is not available in production preview mode
- For development with hot reload, use `npm run dev` (port 5173)
- Remember to update redirect URI in Azure AD if changing ports

## Production Deployment

For production deployment:

1. Update `.env` with production values:
   ```env
   VITE_DYNAMICS_URL=https://yourorg.crm.dynamics.com
   VITE_REDIRECT_URI=https://your-production-domain.com
   ```

2. Add production redirect URI to Azure AD app registration

3. Build the application:
   ```bash
   npm run build
   ```

4. Deploy the `dist/` folder to your web server

## Related Documentation

- [MSAL.js Documentation](https://github.com/AzureAD/microsoft-authentication-library-for-js)
- [Dataverse Web API Reference](https://docs.microsoft.com/en-us/power-apps/developer/data-platform/webapi/overview)
- [Azure AD App Registration Guide](https://docs.microsoft.com/en-us/azure/active-directory/develop/quickstart-register-app)