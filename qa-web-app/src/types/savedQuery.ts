import { IQueryDefinition } from "./index";

export enum QueryCategory {
    Sales = "Sales",
    Service = "Service",
    Marketing = "Marketing",
    Finance = "Finance",
    Operations = "Operations",
    Reports = "Reports",
    Custom = "Custom"
}

export enum QueryPermissionLevel {
    View = "view",
    Edit = "edit"
}

export interface IQueryShareTarget {
    type: "user" | "team" | "businessUnit";
    id: string;
    name?: string;
    permissionLevel: QueryPermissionLevel;
}

export interface IQueryTemplateParameter {
    id: string;
    label: string;
    attributeName: string;
    defaultValue?: string | number | boolean;
    description?: string;
}

export interface IQueryValidationIssue {
    level: "warning" | "error";
    message: string;
}

export interface ISavedQuery {
    id: string;
    name: string;
    description?: string;
    entityName: string;
    query: IQueryDefinition;
    fetchXml: string;
    createdBy: string;
    createdOn: Date;
    modifiedBy: string;
    modifiedOn: Date;
    isPublic: boolean;
    isTemplate: boolean;
    category?: string;
    shares?: IQueryShareTarget[];
    usageInstructions?: string;
    exampleResults?: Record<string, unknown>[];
    parameters?: IQueryTemplateParameter[];
    favorite?: boolean;
}

export interface IRecentQueryEntry {
    id: string;
    savedQueryId?: string;
    name: string;
    entityName: string;
    query: IQueryDefinition;
    fetchXml: string;
    executedOn: Date;
}

export interface IQueryImportExportPayload {
    version: string;
    exportedOn: string;
    queries: ISavedQuery[];
}

export interface IQueryLoadValidationResult {
    isValid: boolean;
    issues: IQueryValidationIssue[];
}

// Made with Bob
