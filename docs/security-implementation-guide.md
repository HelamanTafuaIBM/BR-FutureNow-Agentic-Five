# Security Implementation Guide

This document provides comprehensive guidance for implementing role-based access control and security features in the D365 Advanced Find Replica application.

---

## Security Architecture Overview

The application implements a **multi-layered security model** that respects and enforces Dynamics 365's native security framework:

1. **Entity-Level Security:** User's security roles determine which entities they can access
2. **Field-Level Security:** Field security profiles control attribute visibility
3. **Row-Level Security:** Dataverse enforces record-level access automatically
4. **Query Execution Security:** All queries run in user's security context

---

## Security Layers

### Layer 1: Entity-Level Security

**Objective:** Show only entities the user has read privilege for.

#### Implementation

```typescript
interface IEntityPrivilege {
  entityName: string;
  privilegeType: PrivilegeType;
  privilegeDepth: PrivilegeDepth;
}

enum PrivilegeType {
  Create = 'Create',
  Read = 'Read',
  Write = 'Write',
  Delete = 'Delete',
  Append = 'Append',
  AppendTo = 'AppendTo',
  Assign = 'Assign',
  Share = 'Share'
}

enum PrivilegeDepth {
  None = 'None',
  Basic = 'Basic',      // User's own records
  Local = 'Local',      // User's business unit
  Deep = 'Deep',        // User's business unit and child BUs
  Global = 'Global'     // All records
}
```

#### Privilege Checking

```typescript
async function hasEntityReadPrivilege(entityName: string): Promise<boolean> {
  const securityContext = await getSecurityContext();
  
  for (const role of securityContext.roles) {
    const privilege = role.privileges.find(
      p => p.entityName === entityName && p.privilegeType === PrivilegeType.Read
    );
    
    if (privilege && privilege.privilegeDepth !== PrivilegeDepth.None) {
      return true;
    }
  }
  
  return false;
}

async function getEntityPrivilegeDepth(entityName: string): Promise<PrivilegeDepth> {
  const securityContext = await getSecurityContext();
  let maxDepth = PrivilegeDepth.None;
  
  for (const role of securityContext.roles) {
    const privilege = role.privileges.find(
      p => p.entityName === entityName && p.privilegeType === PrivilegeType.Read
    );
    
    if (privilege) {
      maxDepth = getHigherDepth(maxDepth, privilege.privilegeDepth);
    }
  }
  
  return maxDepth;
}
```

#### Entity Filtering

```typescript
async function filterEntitiesByPrivilege(
  entities: IEntityMetadata[]
): Promise<IEntityMetadata[]> {
  const accessibleEntities: IEntityMetadata[] = [];
  
  for (const entity of entities) {
    if (await hasEntityReadPrivilege(entity.logicalName)) {
      accessibleEntities.push(entity);
    }
  }
  
  return accessibleEntities;
}
```

---

### Layer 2: Field-Level Security

**Objective:** Show only fields the user has permission to read.

#### Field Security Profiles

```typescript
interface IFieldSecurityProfile {
  profileId: string;
  profileName: string;
  securedFields: ISecuredField[];
}

interface ISecuredField {
  entityName: string;
  attributeName: string;
  canRead: boolean;
  canUpdate: boolean;
  canCreate: boolean;
}
```

#### Field Security Checking

```typescript
async function hasFieldReadPermission(
  entityName: string,
  attributeName: string
): Promise<boolean> {
  const securityContext = await getSecurityContext();
  
  // Check if field is secured
  const isSecured = await isFieldSecured(entityName, attributeName);
  if (!isSecured) {
    return true; // Non-secured fields are accessible to all
  }
  
  // Check user's field security profiles
  for (const profile of securityContext.fieldSecurityProfiles) {
    const securedField = profile.securedFields.find(
      f => f.entityName === entityName && f.attributeName === attributeName
    );
    
    if (securedField && securedField.canRead) {
      return true;
    }
  }
  
  return false;
}

async function isFieldSecured(
  entityName: string,
  attributeName: string
): Promise<boolean> {
  // Query Dataverse metadata to check if field has field security enabled
  const metadata = await dataverseService.getAttributeMetadata(entityName, attributeName);
  return metadata.isSecured;
}
```

#### Attribute Filtering

```typescript
async function filterAttributesBySecurity(
  entityName: string,
  attributes: IAttributeMetadata[]
): Promise<IAttributeMetadata[]> {
  const accessibleAttributes: IAttributeMetadata[] = [];
  
  for (const attribute of attributes) {
    if (await hasFieldReadPermission(entityName, attribute.logicalName)) {
      accessibleAttributes.push(attribute);
    } else {
      // Mark as secured but don't include
      console.log(`Field ${attribute.logicalName} is secured and user has no access`);
    }
  }
  
  return accessibleAttributes;
}
```

---

### Layer 3: Row-Level Security

**Objective:** Ensure users only see records they have access to.

#### Security Context

Row-level security is automatically enforced by Dataverse based on:
- User's security roles
- Business unit hierarchy
- Team memberships
- Record ownership
- Sharing rules

#### Implementation

```typescript
// Row-level security is handled by Dataverse automatically
// The application just needs to execute queries in the user's context

async function executeQueryWithSecurity(query: IQueryDefinition): Promise<any[]> {
  // Generate FetchXML
  const fetchXml = buildFetchXml(query);
  
  // Execute via Dataverse Web API
  // Dataverse automatically applies row-level security
  const results = await dataverseService.retrieveMultiple(
    query.entityName,
    fetchXml
  );
  
  return results;
}
```

#### Privilege Depth Impact

| Depth | Records Accessible |
|-------|-------------------|
| Basic | Only records owned by the user |
| Local | Records owned by users in the same business unit |
| Deep | Records owned by users in the same business unit and child business units |
| Global | All records in the organization |

---

## Security Context Management

### Loading Security Context

```typescript
interface ISecurityContext {
  userId: string;
  userName: string;
  businessUnitId: string;
  businessUnitName: string;
  roles: ISecurityRole[];
  fieldSecurityProfiles: IFieldSecurityProfile[];
  teams: ITeam[];
  loadedAt: Date;
}

async function loadSecurityContext(): Promise<ISecurityContext> {
  // Get current user
  const user = await dataverseService.getCurrentUser();
  
  // Get user's security roles
  const roles = await dataverseService.getUserSecurityRoles(user.userId);
  
  // Get user's field security profiles
  const profiles = await dataverseService.getUserFieldSecurityProfiles(user.userId);
  
  // Get user's teams
  const teams = await dataverseService.getUserTeams(user.userId);
  
  return {
    userId: user.userId,
    userName: user.userName,
    businessUnitId: user.businessUnitId,
    businessUnitName: user.businessUnitName,
    roles,
    fieldSecurityProfiles: profiles,
    teams,
    loadedAt: new Date()
  };
}
```

### Caching Security Context

```typescript
class SecurityContextCache {
  private context: ISecurityContext | null = null;
  private ttl: number = 1800000; // 30 minutes
  
  async get(): Promise<ISecurityContext> {
    if (this.context && this.isValid()) {
      return this.context;
    }
    
    this.context = await loadSecurityContext();
    return this.context;
  }
  
  private isValid(): boolean {
    if (!this.context) return false;
    const age = Date.now() - this.context.loadedAt.getTime();
    return age < this.ttl;
  }
  
  invalidate(): void {
    this.context = null;
  }
  
  async refresh(): Promise<ISecurityContext> {
    this.invalidate();
    return await this.get();
  }
}
```

---

## Security UI Indicators

### Visual Indicators

```typescript
// Component to show security status
function SecurityIndicator({ entityName, attributeName }: SecurityIndicatorProps) {
  const [isSecured, setIsSecured] = useState(false);
  const [hasAccess, setHasAccess] = useState(true);
  
  useEffect(() => {
    checkSecurity();
  }, [entityName, attributeName]);
  
  async function checkSecurity() {
    const secured = await isFieldSecured(entityName, attributeName);
    setIsSecured(secured);
    
    if (secured) {
      const access = await hasFieldReadPermission(entityName, attributeName);
      setHasAccess(access);
    }
  }
  
  if (!isSecured) return null;
  
  return (
    <Tooltip content={hasAccess ? "Secured field - you have access" : "Secured field - no access"}>
      <Icon 
        iconName={hasAccess ? "Lock" : "LockSolid"} 
        style={{ color: hasAccess ? "green" : "red" }}
      />
    </Tooltip>
  );
}
```

### Access Denied Messages

```typescript
function AccessDeniedMessage({ type, name }: AccessDeniedProps) {
  const messages = {
    entity: `You don't have permission to access the ${name} entity. Contact your system administrator to request access.`,
    field: `The field ${name} is secured and you don't have permission to view it. Contact your system administrator to request access.`,
    record: `You don't have permission to view this record. It may be owned by another user or business unit.`
  };
  
  return (
    <MessageBar messageBarType={MessageBarType.warning}>
      {messages[type]}
    </MessageBar>
  );
}
```

---

## Security Validation

### Query Validation

```typescript
async function validateQuerySecurity(query: IQueryDefinition): Promise<ValidationResult> {
  const errors: string[] = [];
  
  // Check entity access
  if (!await hasEntityReadPrivilege(query.entityName)) {
    errors.push(`No read access to entity: ${query.entityName}`);
  }
  
  // Check attribute access
  for (const column of query.columns) {
    if (!await hasFieldReadPermission(query.entityName, column)) {
      errors.push(`No read access to field: ${column}`);
    }
  }
  
  // Check filter conditions
  for (const condition of getAllConditions(query.filter)) {
    if (!await hasFieldReadPermission(query.entityName, condition.attributeName)) {
      errors.push(`No read access to field in filter: ${condition.attributeName}`);
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}
```

### Pre-Execution Validation

```typescript
async function executeQueryWithValidation(query: IQueryDefinition): Promise<any[]> {
  // Validate security
  const validation = await validateQuerySecurity(query);
  
  if (!validation.isValid) {
    throw new SecurityError(
      'Query validation failed',
      validation.errors
    );
  }
  
  // Execute query
  return await executeQueryWithSecurity(query);
}
```

---

## Security Error Handling

### Error Types

```typescript
class SecurityError extends Error {
  constructor(
    message: string,
    public details: string[]
  ) {
    super(message);
    this.name = 'SecurityError';
  }
}

class PrivilegeError extends SecurityError {
  constructor(
    public entityName: string,
    public privilegeType: PrivilegeType
  ) {
    super(
      `Insufficient privileges for ${privilegeType} on ${entityName}`,
      [`Required privilege: ${privilegeType}`, `Entity: ${entityName}`]
    );
  }
}

class FieldSecurityError extends SecurityError {
  constructor(
    public entityName: string,
    public attributeName: string
  ) {
    super(
      `No access to secured field ${attributeName} on ${entityName}`,
      [`Field: ${attributeName}`, `Entity: ${entityName}`]
    );
  }
}
```

### Error Handling

```typescript
async function handleSecurityError(error: Error): Promise<void> {
  if (error instanceof PrivilegeError) {
    showNotification({
      type: 'error',
      title: 'Access Denied',
      message: `You don't have ${error.privilegeType} privilege for ${error.entityName}. Contact your administrator.`
    });
  } else if (error instanceof FieldSecurityError) {
    showNotification({
      type: 'warning',
      title: 'Field Not Accessible',
      message: `The field ${error.attributeName} is secured. Contact your administrator for access.`
    });
  } else if (error instanceof SecurityError) {
    showNotification({
      type: 'error',
      title: 'Security Error',
      message: error.message,
      details: error.details
    });
  }
}
```

---

## Security Auditing

### Audit Logging

```typescript
interface IAuditLog {
  timestamp: Date;
  userId: string;
  userName: string;
  action: string;
  entityName?: string;
  recordId?: string;
  success: boolean;
  errorMessage?: string;
}

class SecurityAuditor {
  async logAccess(
    action: string,
    entityName: string,
    success: boolean,
    errorMessage?: string
  ): Promise<void> {
    const context = await getSecurityContext();
    
    const log: IAuditLog = {
      timestamp: new Date(),
      userId: context.userId,
      userName: context.userName,
      action,
      entityName,
      success,
      errorMessage
    };
    
    // Log to console (in production, send to logging service)
    console.log('[SECURITY AUDIT]', log);
    
    // Optionally, write to Dataverse audit entity
    if (!success) {
      await this.writeToAuditEntity(log);
    }
  }
  
  private async writeToAuditEntity(log: IAuditLog): Promise<void> {
    // Write failed access attempts to custom audit entity
    await dataverseService.create('brcicls_securityaudit', {
      brcicls_timestamp: log.timestamp,
      brcicls_userid: log.userId,
      brcicls_action: log.action,
      brcicls_entityname: log.entityName,
      brcicls_success: log.success,
      brcicls_errormessage: log.errorMessage
    });
  }
}
```

### Audit Events

Log these security events:
- Entity access attempts (success/failure)
- Field access attempts (success/failure)
- Query execution (with FetchXML)
- Security context refresh
- Privilege escalation attempts
- Suspicious activity patterns

---

## Security Best Practices

### 1. Principle of Least Privilege
- Grant minimum necessary permissions
- Use specific security roles
- Avoid System Administrator role for regular users
- Review permissions regularly

### 2. Defense in Depth
- Multiple security layers
- Client-side validation (UX)
- Server-side enforcement (security)
- Audit logging (compliance)

### 3. Secure by Default
- Deny access by default
- Explicit permission grants
- Fail securely on errors
- Clear error messages

### 4. Regular Security Reviews
- Audit user permissions quarterly
- Review security roles
- Check field security profiles
- Monitor audit logs

### 5. Security Testing
- Test with different security roles
- Test privilege escalation scenarios
- Test field security
- Test row-level security
- Penetration testing

---

## Security Testing Scenarios

### Test Cases

#### 1. Entity-Level Security
```typescript
describe('Entity Security', () => {
  it('should show only accessible entities', async () => {
    // User with limited access
    const entities = await getAccessibleEntities();
    expect(entities).not.toContain('SystemUser');
    expect(entities).toContain('Account');
  });
  
  it('should deny access to restricted entity', async () => {
    await expect(
      executeQuery({ entityName: 'SystemUser', columns: ['fullname'] })
    ).rejects.toThrow(PrivilegeError);
  });
});
```

#### 2. Field-Level Security
```typescript
describe('Field Security', () => {
  it('should hide secured fields without access', async () => {
    const attributes = await getAccessibleAttributes('Account');
    expect(attributes).not.toContain('ssn'); // Secured field
  });
  
  it('should show secured fields with access', async () => {
    // User with field security profile
    const attributes = await getAccessibleAttributes('Account');
    expect(attributes).toContain('creditlimit'); // Secured but accessible
  });
});
```

#### 3. Row-Level Security
```typescript
describe('Row Security', () => {
  it('should return only owned records (Basic)', async () => {
    // User with Basic privilege depth
    const results = await executeQuery({
      entityName: 'Account',
      columns: ['name']
    });
    
    // All results should be owned by current user
    results.forEach(record => {
      expect(record.ownerid).toBe(currentUserId);
    });
  });
  
  it('should return BU records (Local)', async () => {
    // User with Local privilege depth
    const results = await executeQuery({
      entityName: 'Account',
      columns: ['name']
    });
    
    // All results should be in same business unit
    results.forEach(record => {
      expect(record.owningbusinessunit).toBe(currentBusinessUnitId);
    });
  });
});
```

---

## Security Compliance

### GDPR Compliance
- Respect data access rights
- Implement data minimization
- Audit data access
- Support data portability
- Enable data deletion

### SOC 2 Compliance
- Access control
- Audit logging
- Security monitoring
- Incident response
- Regular security reviews

### HIPAA Compliance (if applicable)
- Encrypt data in transit
- Audit all access
- Implement access controls
- Regular security assessments
- Business associate agreements

---

## Security Monitoring

### Metrics to Track
- Failed access attempts
- Privilege escalation attempts
- Unusual query patterns
- Security context refresh rate
- Field security violations
- Entity access patterns

### Alerts
- Multiple failed access attempts
- Access to sensitive entities
- Unusual query complexity
- Off-hours access
- Privilege changes

---

*Security Implementation Guide for D365 Advanced Find Replica*