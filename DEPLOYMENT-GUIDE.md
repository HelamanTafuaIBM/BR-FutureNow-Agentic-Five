# Dynamics 365 Advanced Find Control - Production Deployment Guide

## Pre-Deployment Summary

### Issues Found and Fixed

1. **✅ Mock Configuration Removed**
   - Updated [`config.prod.ts`](qa-web-app/src/config/config.prod.ts:1) to disable mocks in production
   - Changed `useMocks: false` to ensure real Dataverse connections
   - Enabled performance monitoring for production

2. **✅ MCP Server URL Configuration**
   - Removed hardcoded empty MCP URL in [`AdvancedFindControl.tsx`](qa-web-app/src/components/AdvancedFindControl.tsx:215)
   - Now uses `appConfig.mcpServerUrl` from environment configuration
   - MCP connection is optional - control works without it using Dataverse metadata

3. **✅ Security Context**
   - Production uses real Dataverse security context from [`dataverseService.ts`](qa-web-app/src/services/dataverseService.ts:101)
   - Mock security config only used in development mode
   - Field-level security properly enforced

4. **✅ Service Layer**
   - [`useDataverse.ts`](qa-web-app/src/hooks/useDataverse.ts:32) correctly switches between mock and real services
   - [`useMCPSchema.ts`](qa-web-app/src/hooks/useMCPSchema.ts:25) properly handles production MCP connections
   - All services respect `appConfig.useMocks` flag

### Code Quality Notes

**No Critical Issues Found:**
- ✅ No hardcoded credentials or sensitive data
- ✅ Proper error handling throughout
- ✅ Security filtering implemented correctly
- ✅ FetchXML generation is production-ready
- ✅ No XML escaping issues (intentionally simplified per AGENTS.md)

**Minor Observations:**
- Performance monitoring enabled in production (recommended)
- Console logging in [`mcpService.ts`](qa-web-app/src/services/mcpService.ts:59) is verbose but acceptable
- MCP connection is optional - control degrades gracefully without it

---

## Deployment Checklist

### Phase 1: Pre-Deployment Preparation

#### 1.1 Build Configuration
- [ ] Verify Node.js 18+ installed
- [ ] Verify Power Platform CLI installed (`pac --version`)
- [ ] Clean previous builds: `npm run clean`
- [ ] Install dependencies: `npm install`
- [ ] Run tests: `npm run test`
- [ ] Run linter: `npm run lint` (119 warnings are acceptable - no errors)

#### 1.2 Environment Configuration
- [ ] Set `NODE_ENV=production` for build
- [ ] Configure MCP server URL (if using MCP):
  - Update [`config.prod.ts`](qa-web-app/src/config/config.prod.ts:4) with actual MCP endpoint
  - Or leave empty to use Dataverse metadata only
- [ ] Review timeout settings (default: 30000ms)
- [ ] Confirm performance monitoring preference

#### 1.3 Build Production Package
```bash
cd qa-web-app
npm run clean
npm run build
```

Expected output location: `qa-web-app/out/controls/`

---

### Phase 2: Solution Packaging

#### 2.1 Create Solution Structure

**Important:** PAC CLI requires a valid project name without special characters. Create solution in a separate directory:

```bash
# Create solution directory (from repository root)
mkdir AdvancedFindSolution
cd AdvancedFindSolution

# Initialize solution with valid name
pac solution init --publisher-name BRCICLS --publisher-prefix brcicls

# Add PCF control reference (use absolute or relative path)
pac solution add-reference --path ../qa-web-app
```

#### 2.2 Build Solution

**Option A: Using MSBuild (Recommended)**
```bash
# From AdvancedFindSolution directory
msbuild /t:build /restore
```

**Option B: Direct PCF Build and Manual Packaging**
```bash
# Build PCF control first
cd ../qa-web-app
npm run build

# The built control is in: qa-web-app/out/controls/
# Manually import this to D365 or use solution packaging
```

#### 2.3 Verify Package Contents
- [ ] ControlManifest.xml present
- [ ] Bundle.js generated correctly
- [ ] Solution.xml configured
- [ ] Version number correct (format: MAJOR.MINOR.PATCH.BUILD)

---

### Phase 3: Dynamics 365 Environment Setup

#### 3.1 Environment Prerequisites
- [ ] Dynamics 365 version 9.2 or higher
- [ ] System Administrator access
- [ ] Network connectivity to D365 environment
- [ ] (Optional) MCP server accessible from D365 environment

#### 3.2 Authentication
```bash
# Authenticate to target environment
pac auth create --url https://yourorg.crm.dynamics.com
```

#### 3.3 Import Solution

**Option A: Via Power Platform Admin Center**
1. Navigate to https://admin.powerplatform.microsoft.com
2. Select target environment
3. Go to Solutions → Import solution
4. Upload `AdvancedFind_managed.zip`
5. Review components and dependencies
6. Click Import and wait for completion

**Option B: Via PAC CLI**
```bash
pac solution import --path AdvancedFind_managed.zip --async
```

#### 3.4 Verify Import
- [ ] Solution appears in Solutions list
- [ ] No import errors or warnings
- [ ] PCF control registered successfully
- [ ] Version number matches expected

---

### Phase 4: Configuration

#### 4.1 MCP Server Configuration (Optional)

If using MCP for enhanced metadata:

**Option 1: Update config.prod.ts before build**
```typescript
mcpServerUrl: "https://your-mcp-server.com/api"
```

**Option 2: Environment-specific configuration**
- Create environment variable in D365
- Update control to read from environment settings
- Requires custom configuration entity

#### 4.2 Security Roles

Create or assign these security roles:

**Advanced Find User (Basic Access)**
- Read access to target entities
- Execute queries
- View results

**Advanced Find Power User**
- All User permissions
- Save queries
- Share queries
- Create templates

**Advanced Find Administrator**
- All Power User permissions
- Manage templates
- Configure settings
- View all saved queries

#### 4.3 Assign Security Roles
1. Navigate to Settings → Security → Users
2. Select users who need access
3. Manage Roles → Add appropriate role
4. Save changes

---

### Phase 5: Add Control to Forms

#### 5.1 Add to Entity Form
1. Navigate to target entity (e.g., Account, Contact)
2. Open main form for editing
3. Add new section: "Advanced Find"
4. Insert custom control:
   - Control: `BRCICLSControls.AdvancedFind`
   - Namespace: `BRCICLSControls`
   - Constructor: `AdvancedFind`

#### 5.2 Configure Control Properties
- **entityName** (optional): Default entity logical name
- **defaultView** (optional): Default view identifier

#### 5.3 Publish Form
- Save form changes
- Publish all customizations
- Clear browser cache

---

### Phase 6: Testing and Verification

#### 6.1 Functional Testing
- [ ] Control loads without errors
- [ ] Entity selector displays available entities
- [ ] Query builder creates conditions correctly
- [ ] FetchXML generates properly
- [ ] Query execution returns results
- [ ] Results grid displays data
- [ ] Export functionality works
- [ ] Saved queries persist correctly

#### 6.2 Security Testing
- [ ] Users only see entities they have access to
- [ ] Field-level security enforced
- [ ] Secured fields hidden appropriately
- [ ] Role-based filtering works
- [ ] Unauthorized access blocked

#### 6.3 Performance Testing
- [ ] Control loads in < 3 seconds
- [ ] Query execution completes in reasonable time
- [ ] Large result sets handled properly
- [ ] No memory leaks observed
- [ ] Browser console shows no errors

#### 6.4 Integration Testing
- [ ] Dataverse Web API connectivity verified
- [ ] MCP server connection (if configured)
- [ ] FetchXML execution successful
- [ ] Metadata retrieval working
- [ ] Security context loaded correctly

---

### Phase 7: User Enablement

#### 7.1 Documentation
- [ ] User guide provided
- [ ] Administrator guide available
- [ ] Troubleshooting guide accessible
- [ ] Release notes published

#### 7.2 Training
- [ ] User training sessions scheduled
- [ ] Administrator training completed
- [ ] Support team briefed
- [ ] FAQ document created

#### 7.3 Communication
- [ ] Deployment announcement sent
- [ ] Known limitations communicated
- [ ] Support channels established
- [ ] Feedback mechanism in place

---

## Post-Deployment Monitoring

### Week 1: Intensive Monitoring
- [ ] Monitor error logs daily
- [ ] Track user adoption
- [ ] Collect initial feedback
- [ ] Address critical issues immediately

### Week 2-4: Regular Monitoring
- [ ] Review error logs weekly
- [ ] Analyze usage patterns
- [ ] Gather user feedback
- [ ] Plan improvements

### Ongoing: Maintenance
- [ ] Monthly performance reviews
- [ ] Quarterly security audits
- [ ] Regular dependency updates
- [ ] Feature enhancement planning

---

## Troubleshooting Guide

### Issue: Control Doesn't Load

**Symptoms:** Blank space where control should appear

**Solutions:**
1. Check browser console for errors
2. Verify solution imported successfully
3. Confirm user has required security role
4. Clear browser cache and refresh
5. Check PCF control registration

### Issue: "No entities available" Error

**Symptoms:** Entity selector is empty

**Solutions:**
1. Verify user has read access to entities
2. Check security role assignments
3. Confirm entity metadata accessible
4. Review field-level security settings

### Issue: MCP Connection Fails

**Symptoms:** Warning about MCP connection

**Solutions:**
1. Verify MCP server URL in configuration
2. Check network connectivity
3. Validate MCP server is running
4. Review CORS settings
5. **Note:** Control works without MCP using Dataverse metadata

### Issue: Queries Return No Results

**Symptoms:** Query executes but shows no data

**Solutions:**
1. Verify user has read access to entity
2. Check FetchXML syntax
3. Review filter conditions
4. Confirm data exists in entity
5. Check field-level security

### Issue: Performance is Slow

**Symptoms:** Long load times or query execution

**Solutions:**
1. Optimize query conditions
2. Reduce result set size
3. Add database indexes
4. Check network latency
5. Review performance monitoring data

---

## Rollback Procedure

If deployment issues occur:

### Step 1: Assess Impact
- Determine severity of issue
- Identify affected users
- Document specific problems

### Step 2: Export User Data
```bash
# Export saved queries if needed
# (Queries stored in browser localStorage)
```

### Step 3: Uninstall Solution
```bash
pac solution delete --solution-name BRCICLSAdvancedFind
```

### Step 4: Restore Previous Version
```bash
pac solution import --path AdvancedFind_v1_backup.zip
```

### Step 5: Verify Rollback
- Test basic functionality
- Confirm users can access
- Verify data integrity

### Step 6: Communicate
- Notify affected users
- Explain rollback reason
- Provide timeline for fix

---

## Support Contacts

### Technical Support
- **Email:** [Configure your support email]
- **Documentation:** See `docs/` directory
- **GitHub Issues:** [Configure your repository]

### Emergency Contacts
- **System Administrator:** [Configure contact]
- **Development Team:** [Configure contact]
- **Microsoft Support:** [Configure support plan]

---

## Appendix A: Build Commands Reference

```bash
# Development (from qa-web-app directory)
npm run build:dev          # Development build
npm run start              # Start test harness
npm run watch              # Watch mode

# Production (from qa-web-app directory)
npm run clean              # Clean build artifacts
npm run build              # Production build
npm run test               # Run all tests
npm run lint               # Check code quality

# Solution Packaging (from separate solution directory)
mkdir AdvancedFindSolution && cd AdvancedFindSolution
pac solution init --publisher-name BRCICLS --publisher-prefix brcicls
pac solution add-reference --path ../qa-web-app
msbuild /t:build /restore
pac solution pack --zipfile AdvancedFind_managed.zip --packagetype Managed

# Import to environment
pac auth create --url https://yourorg.crm.dynamics.com
pac solution import --path AdvancedFind_managed.zip --async
```

---

## Appendix B: Configuration Files

### Key Configuration Files
- [`config.ts`](qa-web-app/src/config/config.ts:1) - Main config selector
- [`config.dev.ts`](qa-web-app/src/config/config.dev.ts:1) - Development settings
- [`config.prod.ts`](qa-web-app/src/config/config.prod.ts:1) - Production settings
- [`ControlManifest.Input.xml`](qa-web-app/AdvancedFind/ControlManifest.Input.xml:1) - PCF manifest
- [`package.json`](qa-web-app/package.json:1) - Dependencies and scripts

### Environment Detection
Production mode is automatically detected via:
```typescript
process.env.NODE_ENV === "production"
```

---

## Appendix C: Architecture Overview

### Component Hierarchy
```
AdvancedFindControl (Shell)
├── EntitySelector
├── QueryBuilder
│   ├── ConditionGroup
│   ├── ConditionRow
│   └── LinkEntityBuilder
├── ResultsGrid
├── FetchXmlViewer
└── SavedQueries
    ├── SaveQueryDialog
    ├── LoadQueryDialog
    └── QueryHistory
```

### Service Layer
- **dataverseService**: Dataverse Web API integration
- **mcpService**: Optional MCP server integration
- **securityService**: Security context management
- **queryStorageService**: Saved queries (localStorage)
- **fetchXmlBuilder**: FetchXML generation

### Data Flow
1. User selects entity → Metadata loaded
2. User builds query → FetchXML generated
3. User executes query → Dataverse Web API called
4. Results returned → Grid populated
5. User saves query → localStorage persisted

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | TBD | Initial production release |

---

**Deployment Guide Version:** 1.0.0  
**Last Updated:** 2026-05-26  
**Prepared By:** Bob (AI Assistant)
