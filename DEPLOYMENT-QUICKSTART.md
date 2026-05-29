# Quick Start Deployment Guide

## Issue with PAC Solution Init

The repository name `BR-FutureNow-Agentic-Five` contains hyphens which PAC CLI doesn't accept. Here's the corrected approach:

## Corrected Deployment Steps

### Step 1: Build the PCF Control

```bash
# Navigate to PCF project
cd qa-web-app

# Clean and build
npm run clean
npm run build

# Verify build output exists
# Should see: qa-web-app/out/controls/AdvancedFind/bundle.js
```

### Step 2: Create Solution in Separate Directory

```bash
# Return to repository root
cd ..

# Create new solution directory
mkdir AdvancedFindSolution
cd AdvancedFindSolution

# Initialize solution (no hyphens in directory name)
pac solution init --publisher-name BRCICLS --publisher-prefix brcicls

# Add PCF control reference
pac solution add-reference --path ../qa-web-app
```

### Step 3: Build Solution Package

```bash
# Build the solution (from AdvancedFindSolution directory)
msbuild /t:build /restore

# Pack as managed solution
pac solution pack --zipfile AdvancedFind_managed.zip --packagetype Managed
```

### Step 4: Import to Dynamics 365

```bash
# Authenticate to your environment
pac auth create --url https://yourorg.crm.dynamics.com

# Import the solution
pac solution import --path AdvancedFind_managed.zip --async

# Check import status
pac solution list
```

## Alternative: Direct PCF Import (Simpler)

If solution packaging fails, you can import the PCF control directly:

### Option A: Via Power Apps Portal

1. Navigate to https://make.powerapps.com
2. Select your environment
3. Go to Solutions → New solution
4. Create solution with publisher BRCICLS
5. Add existing → More → Developer → Custom control
6. Upload the built control from `qa-web-app/out/controls/`

### Option B: Using PAC PCF Push

```bash
# From qa-web-app directory after building
pac pcf push --publisher-prefix brcicls
```

## Troubleshooting

### Error: "Empty or invalid project name"
**Cause:** PAC CLI doesn't accept hyphens in project names  
**Solution:** Create solution in separate directory as shown above

### Error: "Dataverse solution project file with extension '.cdsproj' was not found"
**Cause:** Running `pac solution add-reference` from wrong directory  
**Solution:** Ensure you're in the AdvancedFindSolution directory created by `pac solution init`

### Error: MSBuild not found
**Cause:** Visual Studio Build Tools not installed  
**Solution:** Install Visual Studio 2019/2022 or Build Tools, or use direct PCF import method

## Verification Steps

After import:

1. **Verify Control Registration**
   - Go to Settings → Customizations → Customize the System
   - Navigate to Components → Custom Controls
   - Confirm "BRCICLSControls.AdvancedFind" is listed

2. **Add to Form**
   - Open any entity form (e.g., Account)
   - Add new section
   - Insert custom control: BRCICLSControls.AdvancedFind
   - Save and publish

3. **Test Functionality**
   - Open the form in Dynamics 365
   - Verify control loads
   - Test entity selection
   - Test query building
   - Test query execution

## Complete Command Sequence

```bash
# 1. Build PCF Control
cd qa-web-app
npm run clean
npm run build
cd ..

# 2. Create and Build Solution
mkdir AdvancedFindSolution
cd AdvancedFindSolution
pac solution init --publisher-name BRCICLS --publisher-prefix brcicls
pac solution add-reference --path ../qa-web-app
msbuild /t:build /restore

# 3. Pack and Import
pac solution pack --zipfile AdvancedFind_managed.zip --packagetype Managed
pac auth create --url https://yourorg.crm.dynamics.com
pac solution import --path AdvancedFind_managed.zip --async
```

## Next Steps

After successful import:
1. Assign security roles to users
2. Add control to entity forms
3. Configure MCP server URL (if using)
4. Test with real users
5. Monitor performance

See [`DEPLOYMENT-GUIDE.md`](DEPLOYMENT-GUIDE.md) for comprehensive deployment documentation.