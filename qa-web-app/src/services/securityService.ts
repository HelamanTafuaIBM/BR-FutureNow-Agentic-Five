import type { IInputs } from "../../AdvancedFind/generated/ManifestTypes";
import {
    IAttributeMetadata,
    IEntityMetadata,
    ISecurityContext,
    PrivilegeDepth,
    PrivilegeType
} from "../types";
import {
    canReadAttribute,
    canReadEntity,
    clearPrivilegeCheckerCache,
    getEntityPrivilegeDepth,
    hasAttributePrivilege,
    hasEntityPrivilege
} from "../utils/privilegeChecker";
import { dataverseService } from "./dataverseService";
import { mockDataverseService } from "../mocks/mockDataverseService";
import { appConfig } from "../config/config";

export interface ISecurityServiceOptions {
    cacheTtlMs?: number;
}

export class SecurityService {
    private context: ComponentFramework.Context<IInputs> | null = null;
    private securityContextCache: ISecurityContext | null = null;
    private cacheExpiresAt = 0;
    private readonly cacheTtlMs: number;
    private readonly entityFilterCache = new WeakMap<ISecurityContext, Map<string, IEntityMetadata[]>>();
    private readonly attributeFilterCache = new WeakMap<ISecurityContext, Map<string, IAttributeMetadata[]>>();

    constructor(options: ISecurityServiceOptions = {}) {
        this.cacheTtlMs = options.cacheTtlMs ?? 30 * 60 * 1000;
    }

    /**
     * Initializes the service with the current PCF context.
     */
    public initialize(context: ComponentFramework.Context<IInputs>): void {
        this.context = context;
    }

    /**
     * Loads the current user's security context, using in-memory cache when valid.
     */
    public async getSecurityContext(forceRefresh = false): Promise<ISecurityContext> {
        if (!forceRefresh && this.securityContextCache && Date.now() < this.cacheExpiresAt) {
            return this.securityContextCache;
        }

        // Use mock service in development mode
        const service = appConfig.useMocks ? mockDataverseService : dataverseService;

        if (this.context && !appConfig.useMocks) {
            dataverseService.initialize(this.context);
        }

        const baseContext = await service.getUserSecurityContext();
        const now = Date.now();
        const enrichedContext: ISecurityContext = {
            ...baseContext,
            teamIds: baseContext.teamIds ?? [],
            loadedAt: new Date(now).toISOString(),
            expiresAt: new Date(now + this.cacheTtlMs).toISOString()
        };

        this.securityContextCache = enrichedContext;
        this.cacheExpiresAt = now + this.cacheTtlMs;

        return enrichedContext;
    }

    /**
     * Forces the security context to reload and clears all cached privilege/filter results.
     */
    public async refreshSecurityContext(): Promise<ISecurityContext> {
        this.clearCache();
        return this.getSecurityContext(true);
    }

    /**
     * Clears all in-memory security caches.
     */
    public clearCache(): void {
        if (this.securityContextCache) {
            clearPrivilegeCheckerCache(this.securityContextCache);
            this.entityFilterCache.delete(this.securityContextCache);
            this.attributeFilterCache.delete(this.securityContextCache);
        }

        this.securityContextCache = null;
        this.cacheExpiresAt = 0;
    }

    /**
     * Checks whether the user can read the specified entity.
     */
    public async canReadEntity(entityName: string): Promise<boolean> {
        const securityContext = await this.getSecurityContext();
        return canReadEntity(entityName, securityContext);
    }

    /**
     * Checks whether the user has the requested entity privilege at the requested depth.
     */
    public async hasEntityPrivilege(
        entityName: string,
        privilegeType: PrivilegeType,
        depth: PrivilegeDepth = PrivilegeDepth.Basic
    ): Promise<boolean> {
        const securityContext = await this.getSecurityContext();
        return hasEntityPrivilege(entityName, privilegeType, depth, securityContext);
    }

    /**
     * Returns the strongest privilege depth for the requested entity privilege.
     */
    public async getEntityPrivilegeDepth(
        entityName: string,
        privilegeType: PrivilegeType = PrivilegeType.Read
    ): Promise<PrivilegeDepth | null> {
        const securityContext = await this.getSecurityContext();
        return getEntityPrivilegeDepth(entityName, privilegeType, securityContext);
    }

    /**
     * Checks whether the user can read the specified attribute.
     */
    public async canReadAttribute(
        entityName: string,
        attributeName: string,
        entityMetadata?: IEntityMetadata
    ): Promise<boolean> {
        const securityContext = await this.getSecurityContext();
        return canReadAttribute(entityName, attributeName, securityContext, entityMetadata);
    }

    /**
     * Checks whether the user has attribute-level privilege for the specified attribute.
     */
    public async hasAttributePrivilege(
        entityName: string,
        attributeName: string,
        attributeMetadata?: IAttributeMetadata
    ): Promise<boolean> {
        const securityContext = await this.getSecurityContext();
        return hasAttributePrivilege(entityName, attributeName, securityContext, attributeMetadata);
    }

    /**
     * Filters entities to those readable by the current user and caches by entity set.
     */
    public async filterEntities(entities: IEntityMetadata[]): Promise<IEntityMetadata[]> {
        const securityContext = await this.getSecurityContext();
        const cacheKey = entities
            .map((entity) => entity.logicalName)
            .sort()
            .join("|");
        const cachedByContext = this.entityFilterCache.get(securityContext);

        if (cachedByContext?.has(cacheKey)) {
            return cachedByContext.get(cacheKey) ?? [];
        }

        const filtered = entities.filter((entity) => canReadEntity(entity.logicalName, securityContext));
        const nextCache = cachedByContext ?? new Map<string, IEntityMetadata[]>();
        nextCache.set(cacheKey, filtered);
        this.entityFilterCache.set(securityContext, nextCache);

        return filtered;
    }

    /**
     * Filters attributes to those readable by the current user and caches by entity.
     */
    public async filterAttributes(
        entityName: string,
        attributes: IAttributeMetadata[],
        entityMetadata?: IEntityMetadata
    ): Promise<IAttributeMetadata[]> {
        const securityContext = await this.getSecurityContext();
        const cacheKey = entityName.toLowerCase();
        const cachedByContext = this.attributeFilterCache.get(securityContext);

        if (cachedByContext?.has(cacheKey)) {
            return cachedByContext.get(cacheKey) ?? [];
        }

        const filtered = attributes.filter((attribute) => {
            return canReadAttribute(entityName, attribute.logicalName, securityContext, entityMetadata);
        });

        const nextCache = cachedByContext ?? new Map<string, IAttributeMetadata[]>();
        nextCache.set(cacheKey, filtered);
        this.attributeFilterCache.set(securityContext, nextCache);

        return filtered;
    }
}

export const securityService = new SecurityService();

// Made with Bob
