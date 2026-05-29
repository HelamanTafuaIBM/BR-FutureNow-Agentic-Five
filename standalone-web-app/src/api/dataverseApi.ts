/**
 * Dataverse API Client
 * 
 * Provides authenticated access to Dynamics 365 Dataverse Web API.
 * Uses MSAL tokens for authentication.
 */

import { getAccessToken } from "../services/authService";
import { getWebApiUrl } from "../config/authConfig";
import {
    IApiHealthResponse,
    IApiSchemaResponse,
    IExecuteQueryRequest,
    IQueryExecutionResult,
    IEntityMetadata,
    AttributeType,
    RequirementLevel,
} from "../types";
import { buildFetchXml } from "../queryUtils";

/**
 * Make an authenticated request to Dataverse Web API
 */
async function makeAuthenticatedRequest<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const token = await getAccessToken();
    const baseUrl = getWebApiUrl();
    const url = endpoint.startsWith("http") ? endpoint : `${baseUrl}${endpoint}`;

    const headers = new Headers(options.headers);
    headers.set("Authorization", `Bearer ${token}`);
    headers.set("OData-MaxVersion", "4.0");
    headers.set("OData-Version", "4.0");
    headers.set("Accept", "application/json");
    headers.set("Content-Type", "application/json; charset=utf-8");
    headers.set("Prefer", "odata.include-annotations=*");

    const response = await fetch(url, {
        ...options,
        headers,
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
            `Dataverse API error (${response.status}): ${errorText}`
        );
    }

    return response.json();
}

/**
 * Get health status of Dataverse connection
 */
export async function getHealth(): Promise<IApiHealthResponse> {
    try {
        // Try to fetch WhoAmI to verify connection
        await makeAuthenticatedRequest("/WhoAmI");

        return {
            status: "ok",
            timestamp: new Date().toISOString(),
            dataverseMode: "configured",
        };
    } catch (error) {
        console.error("[Dataverse] Health check failed:", error);
        return {
            status: "degraded",
            timestamp: new Date().toISOString(),
            dataverseMode: "configured",
        };
    }
}

/**
 * Map Dataverse attribute type to our AttributeType enum
 */
function mapAttributeType(attributeType: string): AttributeType {
    const typeMap: Record<string, AttributeType> = {
        String: AttributeType.String,
        Memo: AttributeType.Memo,
        Integer: AttributeType.Integer,
        BigInt: AttributeType.BigInt,
        Decimal: AttributeType.Decimal,
        Double: AttributeType.Double,
        Money: AttributeType.Money,
        DateTime: AttributeType.DateTime,
        Boolean: AttributeType.Boolean,
        Lookup: AttributeType.Lookup,
        Customer: AttributeType.Customer,
        Owner: AttributeType.Owner,
        Picklist: AttributeType.Picklist,
        MultiSelectPicklist: AttributeType.MultiSelectPicklist,
        Uniqueidentifier: AttributeType.Uniqueidentifier,
    };

    return typeMap[attributeType] || AttributeType.String;
}

/**
 * Get entity metadata (schema) from Dataverse
 */
export async function getSchema(): Promise<IApiSchemaResponse> {
    try {
        // Fetch entity definitions with attributes
        const response = await makeAuthenticatedRequest<any>(
            "/EntityDefinitions?$select=LogicalName,DisplayName,PrimaryIdAttribute,PrimaryNameAttribute,IsCustomEntity,ObjectTypeCode&$expand=Attributes($select=LogicalName,DisplayName,AttributeType,IsValidForRead,IsSecured,RequiredLevel,MaxLength,Targets)&$filter=IsValidForAdvancedFind eq true&$top=50"
        );

        const entities: IEntityMetadata[] = response.value.map((entity: any) => ({
            logicalName: entity.LogicalName,
            displayName: entity.DisplayName?.UserLocalizedLabel?.Label || entity.LogicalName,
            primaryIdAttribute: entity.PrimaryIdAttribute,
            primaryNameAttribute: entity.PrimaryNameAttribute,
            isCustomEntity: entity.IsCustomEntity,
            objectTypeCode: entity.ObjectTypeCode,
            attributes: (entity.Attributes || [])
                .filter((attr: any) => attr.IsValidForRead)
                .map((attr: any) => ({
                    logicalName: attr.LogicalName,
                    displayName: attr.DisplayName?.UserLocalizedLabel?.Label || attr.LogicalName,
                    attributeType: mapAttributeType(attr.AttributeType),
                    isValidForRead: attr.IsValidForRead,
                    isSecured: attr.IsSecured || false,
                    requiredLevel: attr.RequiredLevel?.Value || RequirementLevel.None,
                    maxLength: attr.MaxLength,
                    targets: attr.Targets,
                })),
        }));

        return { entities };
    } catch (error) {
        console.error("[Dataverse] Failed to fetch schema:", error);
        throw error;
    }
}

/**
 * Execute a FetchXML query against Dataverse
 */
export async function executeQuery(
    request: IExecuteQueryRequest
): Promise<IQueryExecutionResult> {
    const startTime = Date.now();

    try {
        const fetchXml = buildFetchXml(request.query);
        const encodedFetchXml = encodeURIComponent(fetchXml);

        // Execute FetchXML query
        const response = await makeAuthenticatedRequest<any>(
            `/${request.query.entityName}s?fetchXml=${encodedFetchXml}`
        );

        const executionTime = Date.now() - startTime;
        const records = response.value || [];

        return {
            records,
            totalCount: records.length,
            executionTime,
            fetchXml,
            hasMorePages: !!response["@odata.nextLink"],
            queryHash: `${request.query.entityName}-${Date.now()}`,
        };
    } catch (error) {
        console.error("[Dataverse] Query execution failed:", error);
        throw error;
    }
}

// Made with Bob