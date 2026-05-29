/**
 * Enumerates supported Dataverse attribute types used by the Advanced Find experience.
 */
export enum AttributeType {
    String = "String",
    Memo = "Memo",
    Integer = "Integer",
    BigInt = "BigInt",
    Decimal = "Decimal",
    Double = "Double",
    Money = "Money",
    DateTime = "DateTime",
    Boolean = "Boolean",
    Lookup = "Lookup",
    Customer = "Customer",
    Owner = "Owner",
    Picklist = "Picklist",
    MultiSelectPicklist = "MultiSelectPicklist",
    Uniqueidentifier = "Uniqueidentifier"
}

/**
 * Enumerates supported query condition operators.
 */
export enum ConditionOperator {
    Equal = "Equal",
    NotEqual = "NotEqual",
    Contains = "Contains",
    DoesNotContain = "DoesNotContain",
    BeginsWith = "BeginsWith",
    EndsWith = "EndsWith",
    GreaterThan = "GreaterThan",
    GreaterEqual = "GreaterEqual",
    LessThan = "LessThan",
    LessEqual = "LessEqual",
    In = "In",
    NotIn = "NotIn",
    Null = "Null",
    NotNull = "NotNull",
    // Date operators - Absolute
    On = "On",
    Before = "Before",
    After = "After",
    Between = "Between",
    OnOrAfter = "OnOrAfter",
    OnOrBefore = "OnOrBefore",
    // Date operators - Relative Hours
    LastXHours = "LastXHours",
    NextXHours = "NextXHours",
    // Date operators - Relative Days
    LastXDays = "LastXDays",
    NextXDays = "NextXDays",
    // Date operators - Relative Weeks
    LastXWeeks = "LastXWeeks",
    NextXWeeks = "NextXWeeks",
    // Date operators - Relative Months
    LastXMonths = "LastXMonths",
    NextXMonths = "NextXMonths",
    // Date operators - Relative Years
    LastXYears = "LastXYears",
    NextXYears = "NextXYears",
    // Date operators - Period Day
    Today = "Today",
    Yesterday = "Yesterday",
    Tomorrow = "Tomorrow",
    // Date operators - Period Week
    ThisWeek = "ThisWeek",
    LastWeek = "LastWeek",
    NextWeek = "NextWeek",
    // Date operators - Period Month
    ThisMonth = "ThisMonth",
    LastMonth = "LastMonth",
    NextMonth = "NextMonth",
    // Date operators - Period Year
    ThisYear = "ThisYear",
    LastYear = "LastYear",
    NextYear = "NextYear",
    // Date operators - Fiscal Year
    ThisFiscalYear = "ThisFiscalYear",
    LastFiscalYear = "LastFiscalYear",
    NextFiscalYear = "NextFiscalYear",
    InFiscalYear = "InFiscalYear",
    // Date operators - Fiscal Period
    ThisFiscalPeriod = "ThisFiscalPeriod",
    LastFiscalPeriod = "LastFiscalPeriod",
    NextFiscalPeriod = "NextFiscalPeriod",
    InFiscalPeriod = "InFiscalPeriod",
    InOrBeforeFiscalPeriod = "InOrBeforeFiscalPeriod",
    InOrAfterFiscalPeriod = "InOrAfterFiscalPeriod",
    // Date operators - Advanced
    OlderThanXDays = "OlderThanXDays",
    OlderThanXMonths = "OlderThanXMonths",
    OlderThanXYears = "OlderThanXYears"
}

/**
 * Logical operators for composing query groups.
 */
export enum LogicalOperator {
    And = "and",
    Or = "or"
}

/**
 * Requirement levels for Dataverse attributes.
 */
export enum RequirementLevel {
    None = "None",
    SystemRequired = "SystemRequired",
    ApplicationRequired = "ApplicationRequired",
    Recommended = "Recommended"
}

/**
 * Privilege types supported in Dataverse role definitions.
 */
export enum PrivilegeType {
    Create = "Create",
    Read = "Read",
    Write = "Write",
    Delete = "Delete",
    Append = "Append",
    AppendTo = "AppendTo",
    Assign = "Assign",
    Share = "Share"
}

/**
 * Privilege depth values used by Dataverse security roles.
 */
export enum PrivilegeDepth {
    Basic = "Basic",
    Local = "Local",
    Deep = "Deep",
    Global = "Global"
}

/**
 * Generic primitive values commonly used in query filters.
 */
export type Primitive = string | number | boolean | Date | null;

/**
 * Supported query value shape.
 */
export type QueryValue = Primitive | Primitive[] | Record<string, unknown>;

/**
 * Utility type for attributes that carry option set definitions.
 */
export type PicklistAttributeMetadata = IAttributeMetadata & {
    attributeType: AttributeType.Picklist | AttributeType.MultiSelectPicklist;
    options: IOptionSetValue[];
};

/**
 * Utility type for attributes that target related entities.
 */
export type LookupAttributeMetadata = IAttributeMetadata & {
    attributeType: AttributeType.Lookup | AttributeType.Customer | AttributeType.Owner;
    targets: string[];
};

/**
 * Basic validation result object for query and metadata checks.
 */
export interface IValidationResult<T = unknown> {
    /**
     * Indicates whether the target object passed validation.
     */
    isValid: boolean;
    /**
     * The validated value when available.
     */
    value?: T;
    /**
     * Validation error messages.
     */
    errors: string[];
}

/**
 * Represents an option set value for a picklist attribute.
 */
export interface IOptionSetValue {
    /**
     * Numeric option value.
     */
    value: number;
    /**
     * User-facing option label.
     */
    label: string;
    /**
     * Indicates whether the option is the default choice.
     */
    isDefault?: boolean;
    /**
     * Optional color token used by the UI.
     */
    color?: string;
}

/**
 * Represents metadata for a Dataverse attribute.
 */
export interface IAttributeMetadata {
    /**
     * Logical name of the attribute.
     */
    logicalName: string;
    /**
     * Display label shown to users.
     */
    displayName: string;
    /**
     * Underlying Dataverse attribute type.
     */
    attributeType: AttributeType;
    /**
     * Indicates whether the attribute can be read.
     */
    isValidForRead: boolean;
    /**
     * Indicates whether the attribute is secured by field-level security.
     */
    isSecured: boolean;
    /**
     * Required level configured for the attribute.
     */
    requiredLevel: RequirementLevel;
    /**
     * Maximum supported string length where applicable.
     */
    maxLength?: number;
    /**
     * Valid target entities for lookup-like fields.
     */
    targets?: string[];
    /**
     * Available option set values for picklist fields.
     */
    options?: IOptionSetValue[];
}

/**
 * Represents metadata for a Dataverse entity.
 */
export interface IEntityMetadata {
    /**
     * Entity logical name.
     */
    logicalName: string;
    /**
     * Entity display name.
     */
    displayName: string;
    /**
     * Primary ID attribute logical name.
     */
    primaryIdAttribute: string;
    /**
     * Primary name attribute logical name.
     */
    primaryNameAttribute: string;
    /**
     * Collection of readable entity attributes.
     */
    attributes: IAttributeMetadata[];
    /**
     * Indicates whether the entity is custom.
     */
    isCustomEntity: boolean;
    /**
     * Dataverse object type code.
     */
    objectTypeCode: number;
}

/**
 * Represents a single query condition.
 */
export interface IQueryCondition {
    /**
     * Unique identifier for the condition.
     */
    id: string;
    /**
     * Target entity logical name.
     */
    entityName: string;
    /**
     * Target attribute logical name.
     */
    attributeName: string;
    /**
     * Operator used for the comparison.
     */
    operator: ConditionOperator;
    /**
     * Primary comparison value.
     */
    value: QueryValue;
    /**
     * Collection of comparison values for multi-value operators.
     */
    values?: QueryValue[];
    /**
     * Optional comment or note explaining the condition's purpose.
     */
    comment?: string;
    /**
     * Whether the condition is enabled (default: true).
     */
    enabled?: boolean;
    /**
     * Whether string comparisons should be case-sensitive (default: false).
     */
    caseSensitive?: boolean;
}

/**
 * Represents a nested filter group.
 */
export interface IQueryGroup {
    /**
     * Unique identifier for the group.
     */
    id: string;
    /**
     * Group operator controlling how child filters combine.
     */
    operator: LogicalOperator;
    /**
     * Direct conditions contained in the group.
     */
    conditions: IQueryCondition[];
    /**
     * Nested child groups.
     */
    groups?: IQueryGroup[];
}

/**
 * Represents sorting configuration for query execution.
 */
export interface IOrderExpression {
    /**
     * Logical name of the attribute to sort.
     */
    attributeName: string;
    /**
     * Sort direction.
     */
    direction: "asc" | "desc";
}

/**
 * Represents a full query definition for the Advanced Find UI.
 */
export interface IQueryDefinition {
    /**
     * Primary entity logical name.
     */
    entityName: string;
    /**
     * Selected attribute logical names.
     */
    columns: string[];
    /**
     * Root query filter definition.
     */
    filter: IQueryGroup;
    /**
     * Optional order-by expressions.
     */
    orderBy?: IOrderExpression[];
    /**
     * Optional top record limit.
     */
    top?: number;
    /**
     * Indicates whether duplicate rows should be removed.
     */
    distinct?: boolean;
    /**
     * Optional link-entities for related entity queries.
     */
    linkEntities?: import("./relationships").ILinkEntity[];
}

/**
 * Represents the field security profile assigned to the current user.
 */
export interface IFieldSecurityProfile {
    /**
     * Profile identifier.
     */
    profileId: string;
    /**
     * Profile display name.
     */
    profileName: string;
    /**
     * Secured attribute logical names available through this profile.
     */
    securedAttributes: string[];
}

/**
 * Represents a Dataverse privilege entry.
 */
export interface IPrivilege {
    /**
     * Privilege identifier.
     */
    privilegeId: string;
    /**
     * Privilege logical or display name.
     */
    privilegeName: string;
    /**
     * Privilege operation type.
     */
    privilegeType: PrivilegeType;
    /**
     * Privilege depth scope.
     */
    depth: PrivilegeDepth;
}

/**
 * Represents a security role assigned to the current user.
 */
export interface ISecurityRole {
    /**
     * Role identifier.
     */
    roleId: string;
    /**
     * Role display name.
     */
    roleName: string;
    /**
     * Privileges granted through the role.
     */
    privileges: IPrivilege[];
}

/**
 * Represents the current user's security context.
 */
export interface ISecurityContext {
    /**
     * Current user identifier.
     */
    userId: string;
    /**
     * Current business unit identifier.
     */
    businessUnitId: string;
    /**
     * Security roles assigned to the user.
     */
    roles: ISecurityRole[];
    /**
     * Field security profiles assigned to the user.
     */
    fieldSecurityProfiles: IFieldSecurityProfile[];
    /**
     * Optional team identifiers associated with the user.
     */
    teamIds?: string[];
    /**
     * Timestamp indicating when the context was loaded.
     */
    loadedAt?: string;
    /**
     * Optional expiration timestamp for in-memory cache usage.
     */
    expiresAt?: string;
}

export interface IPrivilegeCheckKey {
    entityName: string;
    privilegeType: PrivilegeType;
}

/**
 * Checks whether an attribute is a lookup-like field.
 */
export function isLookupAttribute(attribute: IAttributeMetadata): attribute is LookupAttributeMetadata {
    return (
        attribute.attributeType === AttributeType.Lookup ||
        attribute.attributeType === AttributeType.Customer ||
        attribute.attributeType === AttributeType.Owner
    );
}

/**
 * Checks whether an attribute is a picklist-like field.
 */
export function isPicklistAttribute(attribute: IAttributeMetadata): attribute is PicklistAttributeMetadata {
    return (
        attribute.attributeType === AttributeType.Picklist ||
        attribute.attributeType === AttributeType.MultiSelectPicklist
    );
}

/**
 * Checks whether the provided query value contains multiple values.
 */
export function hasMultipleValues(condition: IQueryCondition): boolean {
    return Array.isArray(condition.values) && condition.values.length > 0;
}

/**
 * Basic attribute metadata validator.
 */
export function validateAttributeMetadata(attribute: IAttributeMetadata): IValidationResult<IAttributeMetadata> {
    const errors: string[] = [];

    if (!attribute.logicalName) {
        errors.push("Attribute logicalName is required.");
    }

    if (!attribute.displayName) {
        errors.push("Attribute displayName is required.");
    }

    if (isLookupAttribute(attribute) && (!attribute.targets || attribute.targets.length === 0)) {
        errors.push("Lookup attributes must define at least one target entity.");
    }

    if (isPicklistAttribute(attribute) && (!attribute.options || attribute.options.length === 0)) {
        errors.push("Picklist attributes must define at least one option.");
    }

    return {
        isValid: errors.length === 0,
        value: errors.length === 0 ? attribute : undefined,
        errors
    };
}

/**
 * Basic query definition validator.
 */
export function validateQueryDefinition(query: IQueryDefinition): IValidationResult<IQueryDefinition> {
    const errors: string[] = [];

    if (!query.entityName) {
        errors.push("Query entityName is required.");
    }

    if (!query.columns || query.columns.length === 0) {
        errors.push("Query must contain at least one selected column.");
    }

    if (!query.filter) {
        errors.push("Query filter is required.");
    }

    return {
        isValid: errors.length === 0,
        value: errors.length === 0 ? query : undefined,
        errors
    };
}

// Export aggregate types
export * from "./aggregates";

// Made with Bob
