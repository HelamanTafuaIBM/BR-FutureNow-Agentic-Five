# Manual Import Guide for Advanced Find PCF Solution

This guide explains how to build and manually import the Advanced Find PCF control solution into Dynamics 365.

## Prerequisites

- ✅ MSBuild installed (Visual Studio 2022 or Build Tools)
- ✅ PowerShell 5.1 or later
- ✅ Access to Dynamics 365 environment with System Administrator or System Customizer role
- ✅ Solution import permissions

## Step 1: Build the Solution Package

Run the build script from the project root directory:

```powershell
.\build-and-package.ps1
```

### Script Options

**Default behavior** (creates both managed and unmanaged packages):
```powershell
.\build-and-package.ps1
```

**Create only unmanaged package** (for development/testing):
```powershell
.\build-and-package.ps1 -PackageType "Unmanaged"
```

**Create only managed package** (for production):
```powershell
.\build-and-package.ps1 -PackageType "Managed"
```

**Specify custom output directory**:
```powershell
.\build-and-package.ps1 -OutputPath "C:\MyDeployments"
```

### What the Script Does

1. ✅ Adds MSBuild to PATH
2. ✅ Cleans previous build artifacts
3. ✅ Builds the PCF control
4. ✅ Builds the solution project
5. ✅ Creates timestamped ZIP files in `DeploymentPackages` folder
6. ✅ Verifies package contents

### Expected Output

```
========================================
Advanced Find PCF Solution Builder
========================================

[1/6] Adding MSBuild to PATH...
  ✓ MSBuild added to PATH
[2/6] Verifying MSBuild...
  ✓ MSBuild found: 18.6.3.22110
[3/6] Cleaning previous builds...
  ✓ Cleaned solution bin directory
  ✓ Cleaned solution obj directory
  ✓ Cleaned PCF output directory
[4/6] Building solution with MSBuild...
  This may take 20-30 seconds...
  ✓ Solution built successfully
[5/6] Verifying package files...
  ✓ Unmanaged package created (XX KB)
  ✓ Managed package created (XX KB)
[6/6] Copying packages to output directory...
  ✓ Created output directory: .\DeploymentPackages
  ✓ Copied unmanaged package
  ✓ Copied managed package

========================================
BUILD COMPLETE!
========================================

Package files ready for import:
  📦 .\DeploymentPackages\AdvancedFindSolution_Unmanaged_YYYYMMDD_HHMMSS.zip
  📦 .\DeploymentPackages\AdvancedFindSolution_Managed_YYYYMMDD_HHMMSS.zip
```

## Step 2: Import Solution to Dynamics 365

### Option A: Using Power Apps Portal (Recommended for Manual Import)

1. **Navigate to Power Apps**
   - Go to https://make.powerapps.com
   - Sign in with your Dynamics 365 credentials

2. **Select Environment**
   - Click the environment selector in the top-right
   - Choose your target environment

3. **Open Solutions**
   - Click **Solutions** in the left navigation

4. **Import Solution**
   - Click **Import solution** button at the top
   - Click **Browse**
   - Select the ZIP file from `DeploymentPackages` folder
   - Click **Next**

5. **Review Import Options**
   - **Unmanaged solution**: Can be edited and deleted
   - **Managed solution**: Locked, recommended for production
   - Click **Import**

6. **Wait for Import**
   - Import typically takes 1-3 minutes
   - You'll see a progress indicator
   - Wait for "Solution imported successfully" message

7. **Verify Import**
   - Find "AdvancedFindSolution" in your solutions list
   - Click on it to view contents
   - Verify "BRCICLSControls.AdvancedFind" control is listed

### Option B: Using PAC CLI

If you have PAC CLI installed and authenticated:

```powershell
# Import unmanaged solution
pac solution import --path ".\DeploymentPackages\AdvancedFindSolution_Unmanaged_YYYYMMDD_HHMMSS.zip"

# Import managed solution
pac solution import --path ".\DeploymentPackages\AdvancedFindSolution_Managed_YYYYMMDD_HHMMSS.zip"
```

## Step 3: Add Control to Your App

### For Canvas Apps

1. **Open or Create Canvas App**
   - Go to https://make.powerapps.com
   - Open existing app or create new one

2. **Import Code Component**
   - Click **Insert** → **Get more components**
   - Go to **Code** tab
   - Find **BRCICLSControls.AdvancedFind**
   - Click **Import**

3. **Add to Screen**
   - In Insert menu, expand **Code components**
   - Click **AdvancedFind**
   - Drag to resize (recommended: full screen)

4. **Configure Properties** (Optional)
   - Select the control
   - In properties panel:
     - `entityName`: Entity to query (e.g., "account", "contact")
     - `defaultView`: View ID to load by default

5. **Save and Publish**
   - Click **File** → **Save**
   - Click **Publish**

### For Model-Driven Apps

1. **Open App Designer**
   - Go to https://make.powerapps.com
   - Select your model-driven app
   - Click **Edit**

2. **Add Custom Page**
   - Click **Add page** → **Custom page**
   - Create new or select existing canvas page
   - Add the AdvancedFind control as described above

3. **Configure Navigation**
   - Add page to site map
   - Set appropriate security roles

4. **Save and Publish**
   - Click **Save**
   - Click **Publish**

## Troubleshooting

### Build Script Fails

**Error: MSBuild not found**
```
Solution: Install Visual Studio 2022 or Build Tools
Download: https://visualstudio.microsoft.com/downloads/
```

**Error: Build failed with exit code 1**
```
Solution: Check that all dependencies are installed
Run: cd qa-web-app && npm install
```

### Import Fails

**Error: Solution already exists**
```
Solution: Delete existing solution first, or increment version number
```

**Error: Missing dependencies**
```
Solution: Import any required solutions first
Check: Solution dependencies in import wizard
```

**Error: Insufficient permissions**
```
Solution: Ensure you have System Administrator or System Customizer role
```

### Control Not Visible After Import

**Issue: Control not in component library**
```
Solution: 
1. Refresh browser
2. Clear browser cache
3. Wait 5 minutes for cache to update
4. Re-import solution if needed
```

**Issue: Control shows error when added**
```
Solution:
1. Check browser console for errors
2. Verify control properties are set correctly
3. Ensure environment has required licenses
```

## Managed vs Unmanaged Solutions

### Unmanaged Solutions
- ✅ Can be edited and customized
- ✅ Can be deleted
- ✅ Best for development and testing
- ❌ Not recommended for production
- ❌ Can cause dependency issues

### Managed Solutions
- ✅ Locked and cannot be edited
- ✅ Clean uninstall
- ✅ Best for production
- ✅ Prevents accidental changes
- ❌ Cannot be customized after import

### Recommendation
- **Development/Test**: Use unmanaged
- **UAT/Staging**: Use managed
- **Production**: Use managed only

## Version Management

The build script creates timestamped packages:
```
AdvancedFindSolution_Unmanaged_20260527_095000.zip
AdvancedFindSolution_Managed_20260527_095000.zip
```

This allows you to:
- Track which version was deployed when
- Roll back to previous versions if needed
- Maintain deployment history

## Next Steps After Import

1. **Test the Control**
   - Create a test Canvas App
   - Add the control
   - Verify it loads and functions correctly

2. **Configure Security**
   - Set appropriate security roles
   - Test with different user permissions
   - Verify data access controls

3. **Deploy to Production**
   - Test thoroughly in UAT first
   - Use managed solution for production
   - Document deployment date and version

4. **Monitor Performance**
   - Check query execution times
   - Monitor user feedback
   - Review error logs

## Support

For issues or questions:
- Check `TROUBLESHOOTING-LOCALHOST.md` for common issues
- Review `DEPLOYMENT-GUIDE.md` for detailed deployment info
- Check browser console for JavaScript errors
- Review Dynamics 365 solution import logs

## Related Documentation

- `DEPLOYMENT-GUIDE.md` - Complete deployment guide
- `DEPLOYMENT-QUICKSTART.md` - Quick start guide
- `ADDING-CONTROL-TO-DYNAMICS.md` - Adding control to apps
- `CANVAS-APP-PACKAGING-GUIDE.md` - Canvas app packaging