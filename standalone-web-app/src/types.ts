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
    On = "On",
    Before = "Before",
    After = "After",
    Between = "Between",
    OnOrAfter = "OnOrAfter",
    OnOrBefore = "OnOrBefore",
    LastXHours = "LastXHours",
    NextXHours = "NextXHours",
    LastXDays = "LastXDays",
    NextXDays = "NextXDays",
    LastXWeeks = "LastXWeeks",
    NextXWeeks = "NextXWeeks",
    LastXMonths = "LastXMonths",
    NextXMonths = "NextXMonths",
    LastXYears = "LastXYears",
    NextXYears = "NextXYears",
    Today = "Today",
    Yesterday = "Yesterday",
    Tomorrow = "Tomorrow",
    ThisWeek = "ThisWeek",
    LastWeek = "LastWeek",
    NextWeek = "NextWeek",
    ThisMonth = "ThisMonth",
    LastMonth = "LastMonth",
    NextMonth = "NextMonth",
    ThisYear = "ThisYear",
    LastYear = "LastYear",
    NextYear = "NextYear",
    ThisFiscalYear = "ThisFiscalYear",
    LastFiscalYear = "LastFiscalYear",
    NextFiscalYear = "NextFiscalYear",
    InFiscalYear = "InFiscalYear",
    ThisFiscalPeriod = "ThisFiscalPeriod",
    LastFiscalPeriod = "LastFiscalPeriod",
    NextFiscalPeriod = "NextFiscalPeriod",
    InFiscalPeriod = "InFiscalPeriod",
    InOrBeforeFiscalPeriod = "InOrBeforeFiscalPeriod",
    InOrAfterFiscalPeriod = "InOrAfterFiscalPeriod",
    OlderThanXDays = "OlderThanXDays",
    OlderThanXMonths = "OlderThanXMonths",
    OlderThanXYears = "OlderThanXYears"
}

export enum LogicalOperator {
    And = "and",
    Or = "or"
}

export enum RequirementLevel {
    None = "None",
    SystemRequired = "SystemRequired",
    ApplicationRequired = "ApplicationRequired",
    Recommended = "Recommended"
}

export type Primitive = string | number | boolean | Date | null;
export type QueryValue = Primitive | Primitive[] | Record<string, unknown>;

export interface IOptionSetValue {
    value: number;
    label: string;
    isDefault?: boolean;
    color?: string;
}

export interface IAttributeMetadata {
    logicalName: string;
    displayName: string;
    attributeType: AttributeType;
    isValidForRead: boolean;
    isSecured: boolean;
    requiredLevel: RequirementLevel;
    maxLength?: number;
    targets?: string[];
    options?: IOptionSetValue[];
}

export interface IEntityMetadata {
    logicalName: string;
    displayName: string;
    primaryIdAttribute: string;
    primaryNameAttribute: string;
    attributes: IAttributeMetadata[];
    isCustomEntity?: boolean;
    objectTypeCode?: number;
}

export interface IQueryCondition {
    id: string;
    entityName: string;
    attributeName: string;
    operator: ConditionOperator;
    value?: QueryValue;
    values?: Primitive[];
}

export interface IQueryGroup {
    id: string;
    operator: LogicalOperator;
    conditions: IQueryCondition[];
    groups: IQueryGroup[];
}

export interface IOrderExpression {
    attributeName: string;
    direction: "asc" | "desc";
}

export interface IQueryDefinition {
    entityName: string;
    columns: string[];
    filter: IQueryGroup;
    orderBy?: IOrderExpression[];
    distinct?: boolean;
    top?: number;
}

export interface IValidationResult<T = unknown> {
    isValid: boolean;
    value?: T;
    errors: string[];
}

export interface IQueryExecutionResult {
    records: Record<string, unknown>[];
    totalCount: number;
    executionTime: number;
    fetchXml: string;
    hasMorePages: boolean;
    queryHash: string;
}

export interface IApiHealthResponse {
    status: "ok" | "degraded";
    timestamp: string;
    dataverseMode: "mock" | "configured";
}

export interface IApiSchemaResponse {
    entities: IEntityMetadata[];
}

export interface IExecuteQueryRequest {
    query: IQueryDefinition;
    entityMetadata: IEntityMetadata;
}

export interface IArchitectureCard {
    title: string;
    description: string;
    bullets: string[];
}

// Made with Bob
