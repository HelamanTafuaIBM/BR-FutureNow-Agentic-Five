import { IInputs } from "../../AdvancedFind/generated/ManifestTypes";
import {
    AttributeType,
    IEntityMetadata,
    IAttributeMetadata,
    IFieldSecurityProfile,
    IPrivilege,
    IQueryDefinition,
    ISecurityContext,
    ISecurityRole,
    PrivilegeDepth,
    PrivilegeType
} from "../types";
import { buildFetchXml } from "./fetchXmlBuilder";
import { filterAttributesBySecurity, filterEntitiesByPrivilege } from "./securityFilter";

type WebApiLike = {
    retrieveMultipleRecords(
        entityLogicalName: string,
        options?: string,
        maxPageSize?: number
    ): Promise<ComponentFramework.WebApi.RetrieveMultipleResponse>;
    retrieveRecord(
        entityLogicalName: string,
        id: string,
        options?: string
    ): Promise<ComponentFramework.WebApi.Entity>;
};

class DataverseServiceError extends Error {
    public readonly details?: unknown;

    constructor(message: string, details?: unknown) {
        super(message);
        this.name = "DataverseServiceError";
        this.details = details;
    }
}

export class DataverseService {
    private context: ComponentFramework.Context<IInputs> | null = null;
    private metadataCache = new Map<string, IEntityMetadata>();
    private securityContextCache: ISecurityContext | null = null;
    private securityCacheExpiresAt = 0;
    private readonly securityCacheTtlMs = 5 * 60 * 1000;

    /**
     * Initializes the Dataverse service with PCF context.
     */
    public initialize(context: ComponentFramework.Context<IInputs>): void {
        this.context = context;
    }

    /**
     * Executes a query definition against Dataverse using generated FetchXML.
     */
    public async executeQuery(query: IQueryDefinition): Promise<Record<string, unknown>[]> {
        const fetchXml = buildFetchXml(query);
        return this.retrieveMultiple(query.entityName, fetchXml);
    }

    /**
     * Retrieves entity metadata from Dataverse and caches the result.
     */
    public async getEntityMetadata(entityName: string): Promise<IEntityMetadata> {
        const cached = this.metadataCache.get(entityName);

        if (cached) {
            return cached;
        }

        const webApi = this.getWebApi();

        try {
            const response = await webApi.retrieveRecord(
                "EntityDefinitions",
                entityName,
                "?$select=LogicalName,DisplayName,PrimaryIdAttribute,PrimaryNameAttribute,ObjectTypeCode,IsCustomEntity"
            );

            const entity: IEntityMetadata = {
                logicalName: this.readString(response, "LogicalName", entityName),
                displayName: this.readLabel(response, "DisplayName", entityName),
                primaryIdAttribute: this.readString(response, "PrimaryIdAttribute", `${entityName}id`),
                primaryNameAttribute: this.readString(response, "PrimaryNameAttribute", "name"),
                attributes: [],
                isCustomEntity: this.readBoolean(response, "IsCustomEntity", false),
                objectTypeCode: this.readNumber(response, "ObjectTypeCode", 0)
            };

            this.metadataCache.set(entityName, entity);
            return entity;
        } catch (error) {
            throw this.toServiceError(`Failed to retrieve metadata for entity "${entityName}".`, error);
        }
    }

    /**
     * Retrieves and caches the current user's security context.
     */
    public async getUserSecurityContext(): Promise<ISecurityContext> {
        if (this.securityContextCache && Date.now() < this.securityCacheExpiresAt) {
            return this.securityContextCache;
        }

        const context = this.requireContext();
        const userId = this.normalizeGuid(context.userSettings.userId);

        try {
            const roles = this.mapSecurityRoles(context.userSettings.securityRoles);
            const fieldSecurityProfiles = await this.getFieldSecurityProfiles(userId);

            const securityContext: ISecurityContext = {
                userId,
                businessUnitId: "",
                roles,
                fieldSecurityProfiles
            };

            this.securityContextCache = securityContext;
            this.securityCacheExpiresAt = Date.now() + this.securityCacheTtlMs;

            return securityContext;
        } catch (error) {
            throw this.toServiceError("Failed to retrieve user security context.", error);
        }
    }

    /**
     * Executes FetchXML via the Dataverse Web API and handles pagination.
     */
    public async retrieveMultiple(
        entityName: string,
        fetchXml: string
    ): Promise<Record<string, unknown>[]> {
        const webApi = this.getWebApi();
        const encodedFetchXml = `?fetchXml=${encodeURIComponent(fetchXml)}`;

        try {
            let nextLink: string | undefined = encodedFetchXml;
            const allEntities: Record<string, unknown>[] = [];

            while (nextLink) {
                const response: ComponentFramework.WebApi.RetrieveMultipleResponse =
                    await webApi.retrieveMultipleRecords(entityName, nextLink, 5000);
                allEntities.push(...this.parseFetchXmlResponse(response.entities));
                nextLink = response.nextLink;
            }

            return allEntities;
        } catch (error) {
            throw this.toServiceError(`Failed to retrieve records for entity "${entityName}".`, error);
        }
    }

    /**
     * Retrieves a single Dataverse record by ID.
     */
    public async retrieveRecord(
        entityName: string,
        id: string,
        columns?: string[]
    ): Promise<Record<string, unknown>> {
        const webApi = this.getWebApi();
        const select = columns && columns.length > 0 ? `?$select=${columns.join(",")}` : undefined;

        try {
            const response = await webApi.retrieveRecord(entityName, this.normalizeGuid(id), select);
            return this.transformRecord(response);
        } catch (error) {
            throw this.toServiceError(`Failed to retrieve record "${id}" from "${entityName}".`, error);
        }
    }

    /**
     * Parses Dataverse entities returned from FetchXML execution.
     */
    public parseFetchXmlResponse(response: ComponentFramework.WebApi.Entity[]): Record<string, unknown>[] {
        return response.map((entity) => this.transformRecord(entity));
    }

    /**
     * Applies entity privilege filtering to metadata lists.
     */
    public async filterEntitiesByPrivilege(entities: IEntityMetadata[]): Promise<IEntityMetadata[]> {
        const securityContext = await this.getUserSecurityContext();
        return filterEntitiesByPrivilege(entities, securityContext);
    }

    /**
     * Applies field security filtering to attribute lists.
     */
    public async filterAttributesBySecurity(
        attributes: IAttributeMetadata[]
    ): Promise<IAttributeMetadata[]> {
        const securityContext = await this.getUserSecurityContext();
        return filterAttributesBySecurity(attributes, securityContext);
    }

    private getWebApi(): WebApiLike {
        const context = this.requireContext();

        if (!context.webAPI) {
            throw new DataverseServiceError("PCF context Web API is unavailable.");
        }

        return context.webAPI as unknown as WebApiLike;
    }

    private requireContext(): ComponentFramework.Context<IInputs> {
        if (!this.context) {
            throw new DataverseServiceError("DataverseService has not been initialized.");
        }

        return this.context;
    }

    private async getFieldSecurityProfiles(userId: string): Promise<IFieldSecurityProfile[]> {
        const webApi = this.getWebApi();

        try {
            const response = await webApi.retrieveMultipleRecords(
                "fieldsecurityprofile",
                `?$select=fieldsecurityprofileid,name&$filter=systemuserid eq ${userId}`
            );

            return response.entities.map((entity) => ({
                profileId: this.readString(entity, "fieldsecurityprofileid", ""),
                profileName: this.readString(entity, "name", "Field Security Profile"),
                securedAttributes: []
            }));
        } catch {
            return [];
        }
    }

    private mapSecurityRoles(securityRoles: string[]): ISecurityRole[] {
        return securityRoles.map((roleId) => ({
            roleId: this.normalizeGuid(roleId),
            roleName: `Role ${roleId}`,
            privileges: this.createDefaultPrivileges(roleId)
        }));
    }

    private createDefaultPrivileges(roleIdentifier: string): IPrivilege[] {
        return [
            {
                privilegeId: `${roleIdentifier}-read`,
                privilegeName: roleIdentifier,
                privilegeType: PrivilegeType.Read,
                depth: PrivilegeDepth.Global
            }
        ];
    }

    private transformRecord(entity: ComponentFramework.WebApi.Entity): Record<string, unknown> {
        const transformed: Record<string, unknown> = {};

        Object.keys(entity).forEach((key) => {
            const value = (entity as Record<string, unknown>)[key];

            if (key.startsWith("_") && key.endsWith("_value")) {
                transformed[key] = value;
                return;
            }

            transformed[key] = this.normalizeValue(value);
        });

        return transformed;
    }

    private normalizeValue(value: unknown): unknown {
        if (typeof value === "string" && this.looksLikeIsoDate(value)) {
            return new Date(value).toISOString();
        }

        return value;
    }

    private looksLikeIsoDate(value: string): boolean {
        return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value);
    }

    private readString(source: Record<string, unknown>, key: string, fallback: string): string {
        const value = source[key];
        return typeof value === "string" ? value : fallback;
    }

    private readNumber(source: Record<string, unknown>, key: string, fallback: number): number {
        const value = source[key];
        return typeof value === "number" ? value : fallback;
    }

    private readBoolean(source: Record<string, unknown>, key: string, fallback: boolean): boolean {
        const value = source[key];
        return typeof value === "boolean" ? value : fallback;
    }

    private readLabel(source: Record<string, unknown>, key: string, fallback: string): string {
        const value = source[key] as
            | { UserLocalizedLabel?: { Label?: string } }
            | undefined;

        return value?.UserLocalizedLabel?.Label ?? fallback;
    }

    private normalizeGuid(value: string): string {
        return value.replace(/[{}]/g, "");
    }

    private toServiceError(message: string, error: unknown): DataverseServiceError {
        if (error instanceof DataverseServiceError) {
            return error;
        }

        return new DataverseServiceError(message, error);
    }
}

export const dataverseService = new DataverseService();

// Made with Bob
