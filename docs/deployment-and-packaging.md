# Deployment and Packaging Strategy

This document outlines the deployment and packaging strategy for the D365 Advanced Find Replica application.

---

## Overview

The application will be packaged as a **Dynamics 365 Managed Solution** that can be deployed to any D365 environment. This approach ensures:
- Easy installation and updates
- Proper dependency management
- Environment isolation
- Professional distribution
- Version control

---

## Solution Components

### 1. PCF Control
- **Component Name:** BRCICLSControls.AdvancedFind
- **Type:** Dataset control
- **Framework:** React + TypeScript
- **Build Output:** Bundle.js, ControlManifest.xml

### 2. Web Resources
- PCF control bundle
- Supporting JavaScript libraries
- CSS stylesheets
- Image assets
- Configuration files

### 3. Custom Entities (Optional)
- **SavedQuery Entity:** Store user's saved queries
  - Fields: Name, Description, EntityName, FetchXML, IsPublic, CreatedBy, etc.
- **QueryTemplate Entity:** Store query templates
  - Fields: Name, Category, Template, IsActive, etc.

### 4. Security Roles
- **Advanced Find User:** Basic access to use the control
- **Advanced Find Power User:** Can save and share queries
- **Advanced Find Administrator:** Full access including templates

### 5. Solution Settings
- MCP server connection string
- Default query settings
- Performance thresholds
- Feature flags

---

## Build Process

### Development Build

```bash
# Install dependencies
npm install

# Build PCF control
npm run build

# Start test harness
npm run dev

# Run tests
npm run test

# Lint code
npm run lint
```

### Production Build

```bash
# Clean previous builds
npm run clean

# Build optimized bundle
npm run build:prod

# Run all tests
npm run test:all

# Create solution package
pac solution pack --zipfile AdvancedFind_1_0_0_0.zip
```

### Build Configuration

**package.json scripts:**
```json
{
  "scripts": {
    "build": "pcf-scripts build",
    "build:prod": "pcf-scripts build --production",
    "clean": "pcf-scripts clean",
    "rebuild": "pcf-scripts rebuild",
    "start": "pcf-scripts start",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "lint": "eslint src --ext .ts,.tsx",
    "format": "prettier --write \"src/**/*.{ts,tsx}\"",
    "pack": "pac solution pack --zipfile AdvancedFind.zip"
  }
}
```

---

## Solution Packaging

### Solution Structure

```
AdvancedFindSolution/
├── ControlManifest.xml
├── Other/
│   ├── Solution.xml
│   └── Customizations.xml
├── WebResources/
│   ├── brcicls_advancedfind_bundle.js
│   ├── brcicls_advancedfind_styles.css
│   └── brcicls_advancedfind_config.json
├── Entities/
│   ├── SavedQuery/
│   └── QueryTemplate/
└── SecurityRoles/
    ├── AdvancedFindUser.xml
    ├── AdvancedFindPowerUser.xml
    └── AdvancedFindAdmin.xml
```

### Solution.xml Configuration

```xml
<?xml version="1.0" encoding="utf-8"?>
<ImportExportXml version="9.2.0.0" SolutionPackageVersion="9.2" 
  languagecode="1033" generatedBy="PAC CLI">
  <SolutionManifest>
    <UniqueName>BRCICLSAdvancedFind</UniqueName>
    <LocalizedNames>
      <LocalizedName description="Advanced Find Replica" languagecode="1033" />
    </LocalizedNames>
    <Descriptions>
      <Description description="Role-based Advanced Find tool for Dynamics 365" 
        languagecode="1033" />
    </Descriptions>
    <Version>1.0.0.0</Version>
    <Managed>1</Managed>
    <Publisher>
      <UniqueName>brcicls</UniqueName>
      <LocalizedNames>
        <LocalizedName description="BRCICLS" languagecode="1033" />
      </LocalizedNames>
    </Publisher>
  </SolutionManifest>
</ImportExportXml>
```

### Creating the Solution Package

```bash
# Initialize solution
pac solution init --publisher-name brcicls --publisher-prefix brcicls

# Add PCF control reference
pac solution add-reference --path ./AdvancedFindControl

# Build solution
msbuild /t:build /restore

# Pack solution as managed
pac solution pack --zipfile AdvancedFind_managed.zip --packagetype Managed

# Pack solution as unmanaged (for development)
pac solution pack --zipfile AdvancedFind_unmanaged.zip --packagetype Unmanaged
```

---

## Deployment Process

### Prerequisites

1. **Power Platform CLI (PAC CLI)** installed
2. **Dynamics 365 environment** (version 9.2+)
3. **System Administrator** access
4. **MCP Server** configured and accessible
5. **Network connectivity** to D365 environment

### Deployment Steps

#### 1. Import Solution

**Via Power Platform Admin Center:**
```
1. Navigate to https://admin.powerplatform.microsoft.com
2. Select target environment
3. Go to Solutions
4. Click "Import solution"
5. Upload AdvancedFind_managed.zip
6. Click "Next" and review components
7. Click "Import"
8. Wait for import to complete
```

**Via PAC CLI:**
```bash
# Authenticate to environment
pac auth create --url https://yourorg.crm.dynamics.com

# Import solution
pac solution import --path AdvancedFind_managed.zip --async
```

#### 2. Configure MCP Connection

```
1. Navigate to Advanced Settings > Settings > Configuration
2. Create new setting: "AdvancedFind.MCPServerUrl"
3. Set value to MCP server endpoint
4. Save configuration
```

#### 3. Assign Security Roles

```
1. Navigate to Settings > Security > Users
2. Select users who should access Advanced Find
3. Manage Roles > Add "Advanced Find User" role
4. For power users, add "Advanced Find Power User" role
5. For administrators, add "Advanced Find Administrator" role
```

#### 4. Add Control to Forms

```
1. Navigate to target entity (e.g., Account)
2. Open main form for editing
3. Add new section for Advanced Find
4. Insert PCF control: BRCICLSControls.AdvancedFind
5. Configure control properties
6. Save and publish form
```

#### 5. Verify Installation

```
1. Open D365 environment
2. Navigate to entity with Advanced Find control
3. Verify control loads correctly
4. Test basic query functionality
5. Verify MCP connection
6. Test security filtering
7. Verify FetchXML export
```

---

## Environment Configuration

### Development Environment

```json
{
  "environment": "development",
  "mcpServerUrl": "http://localhost:3000/mcp",
  "enableDebugLogging": true,
  "enablePerformanceMonitoring": true,
  "cacheTimeout": 300,
  "maxResultsPerPage": 50,
  "enableQueryTemplates": true,
  "enableSavedQueries": true
}
```

### Test Environment

```json
{
  "environment": "test",
  "mcpServerUrl": "https://test-mcp.example.com/api",
  "enableDebugLogging": true,
  "enablePerformanceMonitoring": true,
  "cacheTimeout": 600,
  "maxResultsPerPage": 100,
  "enableQueryTemplates": true,
  "enableSavedQueries": true
}
```

### Production Environment

```json
{
  "environment": "production",
  "mcpServerUrl": "https://mcp.example.com/api",
  "enableDebugLogging": false,
  "enablePerformanceMonitoring": true,
  "cacheTimeout": 1800,
  "maxResultsPerPage": 200,
  "enableQueryTemplates": true,
  "enableSavedQueries": true
}
```

---

## Version Management

### Versioning Strategy

Follow **Semantic Versioning (SemVer)**: MAJOR.MINOR.PATCH.BUILD

- **MAJOR:** Breaking changes, major features
- **MINOR:** New features, backward compatible
- **PATCH:** Bug fixes, minor improvements
- **BUILD:** Build number (auto-incremented)

Example: `1.2.3.456`

### Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0.0 | TBD | Initial release with basic filtering |
| 1.1.0.0 | TBD | Add related entity queries |
| 1.2.0.0 | TBD | Add aggregate functions |
| 1.3.0.0 | TBD | Add saved queries |
| 2.0.0.0 | TBD | Full Advanced Find parity |

### Upgrade Process

```bash
# Export existing solution (backup)
pac solution export --name BRCICLSAdvancedFind --path backup.zip

# Import new version
pac solution import --path AdvancedFind_v2_managed.zip --upgrade

# Verify upgrade
# Test all functionality
# Check for breaking changes
```

---

## Rollback Strategy

### Rollback Steps

1. **Identify Issue:** Determine if rollback is necessary
2. **Export Data:** Export any user data (saved queries)
3. **Uninstall Current Version:** Remove problematic version
4. **Import Previous Version:** Restore from backup
5. **Restore Data:** Import saved queries
6. **Verify Functionality:** Test all features
7. **Communicate:** Notify users of rollback

### Rollback Script

```bash
# Uninstall current version
pac solution delete --solution-name BRCICLSAdvancedFind

# Import previous version
pac solution import --path AdvancedFind_v1_backup.zip

# Verify installation
pac solution list | grep BRCICLSAdvancedFind
```

---

## Monitoring and Maintenance

### Health Checks

Monitor:
- Solution installation status
- PCF control load times
- MCP server connectivity
- Query execution times
- Error rates
- User adoption metrics

### Logging

Log locations:
- **Browser Console:** Client-side errors
- **D365 Plugin Trace Log:** Server-side errors
- **Application Insights:** Telemetry (optional)
- **MCP Server Logs:** Integration issues

### Maintenance Tasks

**Weekly:**
- Review error logs
- Check performance metrics
- Monitor MCP connectivity

**Monthly:**
- Review user feedback
- Analyze usage patterns
- Plan feature updates

**Quarterly:**
- Security audit
- Performance optimization
- Dependency updates

---

## Distribution

### Internal Distribution

1. **Development Team:** Unmanaged solution for testing
2. **QA Team:** Managed solution in test environment
3. **End Users:** Managed solution in production

### External Distribution (Optional)

1. **AppSource:** Publish to Microsoft AppSource
2. **GitHub Releases:** Open source distribution
3. **Private Repository:** Enterprise customers

### Documentation

Provide:
- Installation guide
- User manual
- Administrator guide
- API documentation
- Troubleshooting guide
- Release notes

---

## Security Considerations

### Solution Security

- Sign solution with certificate
- Validate solution integrity
- Scan for vulnerabilities
- Review dependencies
- Audit security roles

### Data Security

- Encrypt sensitive configuration
- Secure MCP connection (HTTPS)
- Validate user permissions
- Audit data access
- Comply with data regulations

### Network Security

- Whitelist MCP server IP
- Use Azure AD authentication
- Enable TLS 1.2+
- Configure CORS properly
- Monitor network traffic

---

## Testing Strategy

### Pre-Deployment Testing

1. **Unit Tests:** All components tested
2. **Integration Tests:** End-to-end scenarios
3. **Performance Tests:** Load and stress testing
4. **Security Tests:** Penetration testing
5. **Accessibility Tests:** WCAG compliance
6. **Browser Tests:** Cross-browser compatibility

### Post-Deployment Testing

1. **Smoke Tests:** Basic functionality
2. **Regression Tests:** Existing features
3. **User Acceptance Tests:** Real user scenarios
4. **Performance Monitoring:** Production metrics

### Test Environments

- **Development:** Developer testing
- **Test:** QA testing
- **Staging:** Pre-production validation
- **Production:** Live environment

---

## Support and Troubleshooting

### Common Issues

**Issue:** Control doesn't load
- **Solution:** Check browser console, verify solution import, check security roles

**Issue:** MCP connection fails
- **Solution:** Verify MCP URL, check network connectivity, validate credentials

**Issue:** Queries return no results
- **Solution:** Check user permissions, verify entity access, review FetchXML

**Issue:** Performance is slow
- **Solution:** Optimize query, add indexes, reduce result set, check network

### Support Channels

- **Email:** support@example.com
- **Documentation:** https://docs.example.com
- **Community Forum:** https://community.example.com
- **GitHub Issues:** https://github.com/org/repo/issues

---

## Continuous Improvement

### Feedback Collection

- In-app feedback form
- User surveys
- Usage analytics
- Error tracking
- Feature requests

### Release Cycle

- **Sprint Duration:** 2 weeks
- **Release Frequency:** Monthly
- **Hotfix Process:** As needed
- **Major Releases:** Quarterly

### Roadmap

**Q1:** Basic filtering and query execution
**Q2:** Related entities and aggregates
**Q3:** Saved queries and templates
**Q4:** Advanced features and optimization

---

*Deployment and Packaging Strategy for D365 Advanced Find Replica*