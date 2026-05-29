# Adding Advanced Find Control to Dynamics 365

## Important: Virtual Control Type

The Advanced Find control is defined as `control-type="virtual"` in the manifest, which means it's a **standalone component**, not a field-bound control. Virtual controls cannot be added directly to entity forms like traditional field controls.

## How to Use Virtual PCF Controls in Dynamics 365

### Option 1: Add to Model-Driven App as Custom Page (Recommended)

**Step 1: Create a Custom Page**
1. Go to https://make.powerapps.com
2. Select your environment
3. Click **Apps** → Select your Model-Driven App → **Edit**
4. In the app designer, click **+ Add page** → **Custom page**
5. Click **+ New custom page**
6. Name it "Advanced Find"
7. In the custom page designer:
   - Add a **Canvas** component
   - Insert the **BRCICLSControls.AdvancedFind** control
   - Configure control properties (entityName, defaultView)
   - Save and publish

**Step 2: Add to App Navigation**
1. In the app designer, add the custom page to navigation
2. Set display name: "Advanced Find"
3. Set icon (optional)
4. Save and publish the app

**Step 3: Access the Control**
- Users can now access Advanced Find from the app's navigation menu

### Option 2: Add as Dashboard Component

**Step 1: Create Dashboard**
1. Go to Settings → Customizations → Customize the System
2. Navigate to Components → Dashboards
3. Create new dashboard
4. Add **Custom Control** component
5. Select **BRCICLSControls.AdvancedFind**
6. Configure properties
7. Save and publish

**Step 2: Set as Default Dashboard**
1. Go to entity (e.g., Account)
2. Set the dashboard as default view
3. Users will see Advanced Find when viewing that entity

### Option 3: Embed in Canvas App (Alternative)

**Step 1: Create Canvas App**
1. Go to https://make.powerapps.com
2. Create new Canvas App
3. Add **Custom** → **Import components**
4. Import **BRCICLSControls.AdvancedFind**
5. Add control to canvas
6. Configure properties

**Step 2: Embed in Model-Driven App**
1. Edit your Model-Driven App
2. Add Canvas App as a page
3. Save and publish

### Option 4: Convert to Field Control (Requires Code Change)

If you need the control on entity forms, you must change the control type:

**Step 1: Update Manifest**
```xml
<!-- Change from: -->
<control ... control-type="virtual" >

<!-- To: -->
<control ... control-type="standard" >

<!-- And add a data-set property: -->
<data-set name="dataSet" display-name-key="Dataset" />
```

**Step 2: Update Control Code**
- Modify `index.ts` to handle dataset binding
- Update `updateView` to work with bound data
- Rebuild and redeploy

**Step 3: Add to Form**
- Now it can be added to forms as a field control
- Bind to a dataset field

## Verification Steps

### Check Control Import
1. Go to Settings → Solutions
2. Open your solution (BRCICLSAdvancedFind)
3. Expand **Controls**
4. Verify **BRCICLSControls.AdvancedFind** is listed

### Check Control Registration
1. Go to Settings → Customizations → Customize the System
2. Navigate to Components → Plug-in Assemblies
3. Look for PCF control registration
4. Or check in **Custom Controls** (may not show for virtual controls)

## Why Virtual Controls Don't Appear on Forms

**Virtual Controls:**
- Standalone components
- Not bound to entity fields
- Used in custom pages, dashboards, canvas apps
- Full-page experiences

**Field Controls (Standard):**
- Bound to entity fields
- Replace default field controls
- Added directly to forms
- Data-driven

## Recommended Approach for Your Use Case

Since Advanced Find is a query builder tool, the best approach is:

### Create a Custom Page in Your Model-Driven App

```
1. Edit your Model-Driven App
2. Add page → Custom page → New
3. Name: "Advanced Find"
4. Add BRCICLSControls.AdvancedFind control
5. Configure:
   - entityName: (leave blank for user selection)
   - defaultView: (optional)
6. Add to app navigation
7. Save and publish
```

Users can then access Advanced Find from the app menu, similar to the native Advanced Find experience.

## Testing the Control

After adding to a custom page:

1. **Open the App**
   - Launch your Model-Driven App
   - Navigate to "Advanced Find" page

2. **Verify Functionality**
   - Control loads without errors
   - Entity selector shows available entities
   - Query builder works
   - Query execution returns results

3. **Check Browser Console**
   - Press F12
   - Look for any errors
   - Verify no mock data warnings

## Troubleshooting

### Control Not Found in Component Library
**Cause:** Solution not imported or control not registered  
**Solution:** Re-import solution, check solution components

### Control Shows Blank Page
**Cause:** JavaScript errors, missing dependencies  
**Solution:** Check browser console, verify React/Fluent libraries loaded

### "Cannot read property of undefined" Errors
**Cause:** PCF context not initialized properly  
**Solution:** Verify control is added to correct page type (custom page, not form)

### Control Works in Test Harness but Not in D365
**Cause:** Environment differences, missing permissions  
**Solution:** Check user security roles, verify Web API access

## Alternative: Use Native Advanced Find

If PCF deployment is too complex, consider:
- Using native Dynamics 365 Advanced Find (already available)
- Extending native Advanced Find with plugins
- Creating a separate web resource page

## Next Steps

1. Choose deployment option (Custom Page recommended)
2. Follow steps for that option
3. Test with users
4. Gather feedback
5. Iterate on design

## Support

For issues with:
- **Control not appearing:** Check solution import and control type
- **Blank page:** Check browser console for errors
- **Functionality issues:** Review [`DEPLOYMENT-GUIDE.md`](DEPLOYMENT-GUIDE.md) and [`DEPLOYMENT-QUICKSTART.md`](DEPLOYMENT-QUICKSTART.md)
