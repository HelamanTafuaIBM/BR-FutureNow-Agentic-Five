# Canvas App Packaging Guide for Advanced Find Control

## Overview

This guide provides step-by-step instructions to package the Advanced Find PCF control for use in Power Apps Canvas Apps and Dynamics 365.

## Current Configuration

The control is configured as:
- **Type:** `virtual` (standalone component)
- **Namespace:** `BRCICLSControls`
- **Constructor:** `AdvancedFind`
- **Version:** `0.1.0`
- **Platform Libraries:** React 16.8.6, Fluent UI 8.29.0

## Prerequisites

✅ Node.js 18+ installed  
✅ Power Platform CLI installed (`pac --version`)  
✅ Visual Studio 2019/2022 or Build Tools (for MSBuild)  
✅ Power Apps environment with maker permissions

## Step-by-Step Packaging Process

### Step 1: Clean and Build the PCF Control

```bash
# Navigate to the PCF project
cd qa-web-app

# Clean previous builds
npm run clean

# Install dependencies (if not already done)
npm install

# Build for production
npm run build

# Verify build output
# Should see: qa-web-app/out/controls/AdvancedFind/bundle.js
```

**Expected Output:**
```
qa-web-app/out/controls/AdvancedFind/
├── bundle.js
├── ControlManifest.xml
└── [other generated files]
```

### Step 2: Create Solution Package

#### Option A: Using PAC Solution (Recommended for Managed Solutions)

```bash
# Return to repository root
cd ..

# Create solution directory
mkdir AdvancedFindSolution
cd AdvancedFindSolution

# Initialize Dataverse solution
pac solution init --publisher-name BRCICLS --publisher-prefix brcicls

# Add PCF control reference
pac solution add-reference --path ../qa-web-app

# Build solution
msbuild /t:build /restore

# Create managed solution package
pac solution pack --zipfile AdvancedFind_managed_1_0_0_0.zip --packagetype Managed

# Create unmanaged solution package (for development)
pac solution pack --zipfile AdvancedFind_unmanaged_1_0_0_0.zip --packagetype Unmanaged
```

#### Option B: Direct PCF Push (Quick Testing)

```bash
# From qa-web-app directory after building
cd qa-web-app

# Authenticate to environment
pac auth create --url https://yourorg.crm.dynamics.com

# Push control directly
pac pcf push --publisher-prefix brcicls
```

### Step 3: Verify Package Contents

The solution package should contain:

```
AdvancedFind_managed_1_0_0_0.zip
├── [Content_Types].xml
├── customizations.xml
├── solution.xml
└── WebResources/
    └── brcicls_BRCICLSControls.AdvancedFind/
        ├── bundle.js
        └── ControlManifest.xml
```

**Verification Checklist:**
- [ ] ZIP file created successfully
- [ ] File size > 1MB (indicates React/Fluent UI bundled)
- [ ] ControlManifest.xml present
- [ ] bundle.js present and not empty

### Step 4: Import to Power Platform

#### Via Power Platform Admin Center

1. Navigate to https://admin.powerplatform.microsoft.com
2. Select target environment
3. Go to **Solutions**
4. Click **Import solution**
5. Upload `AdvancedFind_managed_1_0_0_0.zip`
6. Click **Next**
7. Review components:
   - ✅ Custom Control: BRCICLSControls.AdvancedFind
   - ✅ Web Resources (bundle.js, manifest)
8. Click **Import**
9. Wait for import to complete (may take 2-5 minutes)

#### Via PAC CLI

```bash
# Authenticate to environment
pac auth create --url https://yourorg.crm.dynamics.com

# Import solution
pac solution import --path AdvancedFind_managed_1_0_0_0.zip --async

# Check import status
pac solution list
```

### Step 5: Verify Import Success

1. **Check Solution**
   - Go to https://make.powerapps.com
   - Select environment
   - Solutions → Find "BRCICLSAdvancedFind"
   - Status should be "Installed"

2. **Check Control Registration**
   - In solution, expand **Controls**
   - Verify **BRCICLSControls.AdvancedFind** listed
   - Check version: 0.1.0

3. **Check Web Resources**
   - Expand **Web Resources**
   - Verify bundle.js and manifest present

## Adding to Canvas App

### Method 1: Import as Code Component

1. **Open Canvas App**
   - Go to https://make.powerapps.com
   - Apps → Create new Canvas App (or edit existing)
   - Choose Tablet or Phone layout

2. **Import Component**
   - Click **Insert** → **Get more components**
   - Select **Code** tab
   - Find **BRCICLSControls.AdvancedFind**
   - Click **Import**

3. **Add to Screen**
   - In Insert menu, expand **Code components**
   - Select **AdvancedFind**
   - Drag onto canvas
   - Resize as needed (recommended: full screen)

4. **Configure Properties**
   - Select the control
   - In properties panel:
     - **entityName**: Leave blank or set default entity
     - **defaultView**: Leave blank or set view ID
   - Adjust size: Width = Parent.Width, Height = Parent.Height

5. **Test in Play Mode**
   - Click Play button
   - Verify control loads
   - Test entity selection
   - Test query building

### Method 2: Add to Model-Driven App Custom Page

1. **Edit Model-Driven App**
   - Go to https://make.powerapps.com
   - Apps → Select your Model-Driven App → Edit

2. **Create Custom Page**
   - Click **+ Add page**
   - Select **Custom page**
   - Click **+ New custom page**
   - Name: "Advanced Find"

3. **Add Control**
   - In custom page designer
   - Click **+ Insert** → **Code components**
   - Select **BRCICLSControls.AdvancedFind**
   - Configure properties
   - Save page

4. **Add to Navigation**
   - In app designer, add custom page to navigation
   - Set display name: "Advanced Find"
   - Save and publish app

## Optimal Configuration for Canvas Apps

### Control Properties

```typescript
// In Canvas App formulas:
AdvancedFind1.entityName = ""  // Empty for user selection
AdvancedFind1.defaultView = "" // Empty for default behavior
```

### Recommended Layout

```
Screen1
├── AdvancedFind1
    ├── X: 0
    ├── Y: 0
    ├── Width: Parent.Width
    ├── Height: Parent.Height
    └── Properties:
        ├── entityName: ""
        └── defaultView: ""
```

### Performance Optimization

1. **Single Screen App**
   - Dedicate one screen to Advanced Find
   - Avoid multiple instances

2. **Lazy Loading**
   - Load control only when screen is visible
   - Use `OnVisible` trigger if needed

3. **Memory Management**
   - Clear results when navigating away
   - Use `OnHidden` to cleanup

## Troubleshooting

### Issue: Control Not Found in Component Library

**Symptoms:** Can't find control in "Get more components"

**Solutions:**
1. Verify solution imported successfully
2. Check environment selection (correct environment?)
3. Refresh browser cache (Ctrl+F5)
4. Wait 5-10 minutes for indexing
5. Re-import solution if needed

### Issue: Control Shows Blank Screen

**Symptoms:** Control loads but shows nothing

**Solutions:**
1. Check browser console (F12) for errors
2. Verify React/Fluent UI libraries loaded
3. Check PCF context initialization
4. Verify Web API permissions
5. Check user security roles

### Issue: "Failed to load control" Error

**Symptoms:** Error message when adding control

**Solutions:**
1. Verify bundle.js is not corrupted
2. Check solution package integrity
3. Re-build and re-package control
4. Import unmanaged solution for testing

### Issue: Properties Not Configurable

**Symptoms:** Can't set entityName or defaultView

**Solutions:**
1. Verify properties defined in manifest
2. Check property types match
3. Use correct property names (case-sensitive)
4. Refresh component library

## Testing Checklist

After adding to Canvas App:

- [ ] Control loads without errors
- [ ] Entity selector displays entities
- [ ] User can select entity
- [ ] Query builder shows fields
- [ ] Can add conditions
- [ ] Can execute query
- [ ] Results display correctly
- [ ] FetchXML viewer works
- [ ] Export functions work
- [ ] Saved queries persist
- [ ] No console errors
- [ ] Performance acceptable

## Production Deployment

### Pre-Deployment

1. **Test in Development Environment**
   - Import unmanaged solution
   - Test all functionality
   - Verify with test users

2. **Create Managed Solution**
   - Build managed package
   - Document version number
   - Create release notes

3. **Backup Production**
   - Export existing solutions
   - Document current state
   - Plan rollback procedure

### Deployment

1. **Import to Production**
   - Use managed solution
   - Schedule during maintenance window
   - Monitor import progress

2. **Verify Deployment**
   - Test control functionality
   - Check user access
   - Monitor for errors

3. **User Communication**
   - Announce availability
   - Provide user guide
   - Establish support channel

## Version Management

### Updating the Control

1. **Increment Version**
   - Update version in ControlManifest.Input.xml
   - Update version in package.json
   - Document changes

2. **Rebuild and Repackage**
   ```bash
   cd qa-web-app
   npm run clean
   npm run build
   cd ../AdvancedFindSolution
   msbuild /t:build /restore
   pac solution pack --zipfile AdvancedFind_managed_1_0_1_0.zip --packagetype Managed
   ```

3. **Import Update**
   - Import new version
   - Existing instances auto-update
   - Test after update

## Complete Command Reference

```bash
# Full packaging workflow
cd qa-web-app
npm run clean
npm install
npm run build
cd ..

mkdir AdvancedFindSolution
cd AdvancedFindSolution
pac solution init --publisher-name BRCICLS --publisher-prefix brcicls
pac solution add-reference --path ../qa-web-app
msbuild /t:build /restore
pac solution pack --zipfile AdvancedFind_managed_1_0_0_0.zip --packagetype Managed

pac auth create --url https://yourorg.crm.dynamics.com
pac solution import --path AdvancedFind_managed_1_0_0_0.zip --async
```

## Support and Resources

- **Deployment Guide:** [`DEPLOYMENT-GUIDE.md`](DEPLOYMENT-GUIDE.md)
- **Quick Start:** [`DEPLOYMENT-QUICKSTART.md`](DEPLOYMENT-QUICKSTART.md)
- **Adding to Dynamics:** [`ADDING-CONTROL-TO-DYNAMICS.md`](ADDING-CONTROL-TO-DYNAMICS.md)
- **Microsoft Docs:** https://docs.microsoft.com/powerapps/developer/component-framework/

## Next Steps

1. Follow packaging steps above
2. Import to development environment
3. Test in Canvas App
4. Gather user feedback
5. Deploy to production

---

**Package Version:** 1.0.0  
**Last Updated:** 2026-05-26  
**Control Type:** Virtual PCF Component for Canvas Apps
