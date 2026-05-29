/**
 * Relationship Service
 * Handles loading and caching of entity relationship metadata from Dataverse.
 */

import { IInputs } from "../../AdvancedFind/generated/ManifestTypes";
import {
    IRelationshipMetadata,
    RelationshipType,
    IRelationshipValidationResult
} from "../types/relationships";
import { PrivilegeType } from "../types";

type WebApiLike = {
    retrieveMultipleRecords(
        entityLogicalName: string,
        options?: string,
        maxPageSize?: number
    ): Promise<ComponentFramework.WebApi.RetrieveMultipleResponse>;
};

/**
 * Custom error class for relationship service operations.
 */
export class RelationshipServiceError extends Error {
    public readonly details?: unknown;

    constructor(message: string, details?: unknown) {
        super(message);
        this.name = "RelationshipServiceError";
        this.details = details;
    }
}

/**
 * Service for managing entity relationship metadata.
 */
export class RelationshipService {
    private context: ComponentFramework.Context<IInputs> | null = null;
    private relationshipCache = new Map<string, IRelationshipMetadata[]>();
    private cacheExpiresAt = new Map<string, number>();
    private readonly cacheTtlMs = 10 * 60 * 1000; // 10 minutes

    /**
     * Initializes the relationship service with PCF context.
     */
    public initialize(context: ComponentFramework.Context<IInputs>): void {
        this.context = context;
    }

    /**
     * Retrieves all relationships for a given entity.
     * Results are cached to minimize API calls.
     */
    public async getEntityRelationships(entityName: string): Promise<IRelationshipMetadata[]> {
        // Check cache first
        const cached = this.getCachedRelationships(entityName);
        if (cached) {
            return cached;
        }

        const webApi = this.getWebApi();
        const relationships: IRelationshipMetadata[] = [];

        try {
            // Fetch One-To-Many relationships
            const oneToManyRelationships = await this.fetchOneToManyRelationships(webApi, entityName);
            relationships.push(...oneToManyRelationships);

            // Fetch Many-To-One relationships
            const manyToOneRelationships = await this.fetchManyToOneRelationships(webApi, entityName);
            relationships.push(...manyToOneRelationships);

            // Fetch Many-To-Many relationships
            const manyToManyRelationships = await this.fetchManyToManyRelationships(webApi, entityName);
            relationships.push(...manyToManyRelationships);

            // Cache the results
            this.cacheRelationships(entityName, relationships);

            return relationships;
        } catch (error) {
            throw new RelationshipServiceError(
                `Failed to retrieve relationships for entity "${entityName}".`,
                error
            );
        }
    }

    /**
     * Retrieves a specific relationship by name.
     */
    public async getRelationship(
        entityName: string,
        relationshipName: string
    ): Promise<IRelationshipMetadata | null> {
        const relationships = await this.getEntityRelationships(entityName);
        return relationships.find(r => r.relationshipName === relationshipName) || null;
    }

    /**
     * Filters relationships by user privileges.
     * Only returns relationships where the user has read access to the related entity.
     */
    public async filterRelationshipsByPrivilege(
        relationships: IRelationshipMetadata[],
        userPrivileges: Map<string, Set<PrivilegeType>>
    ): Promise<IRelationshipMetadata[]> {
        return relationships.filter(relationship => {
            const relatedEntityPrivileges = userPrivileges.get(relationship.relatedEntity);
            return relatedEntityPrivileges && relatedEntityPrivileges.has(PrivilegeType.Read);
        });
    }

    /**
     * Validates a relationship configuration.
     */
    public validateRelationship(relationship: IRelationshipMetadata): IRelationshipValidationResult {
        const errors: string[] = [];
        const warnings: string[] = [];

        if (!relationship.relationshipName) {
            errors.push("Relationship name is required.");
        }

        if (!relationship.relatedEntity) {
            errors.push("Related entity is required.");
        }

        if (!relationship.referencingAttribute) {
            errors.push("Referencing attribute is required.");
        }

        if (!relationship.referencedAttribute) {
            errors.push("Referenced attribute is required.");
        }

        if (!relationship.isValidForRead) {
            warnings.push("Relationship is not valid for read operations.");
        }

        if (relationship.relationshipType === RelationshipType.ManyToMany && !relationship.intersectEntity) {
            errors.push("Many-to-Many relationships must specify an intersect entity.");
        }

        return {
            isValid: errors.length === 0,
            errors,
            warnings
        };
    }

    /**
     * Clears the relationship cache for a specific entity or all entities.
     */
    public clearCache(entityName?: string): void {
        if (entityName) {
            this.relationshipCache.delete(entityName);
            this.cacheExpiresAt.delete(entityName);
        } else {
            this.relationshipCache.clear();
            this.cacheExpiresAt.clear();
        }
    }

    /**
     * Searches relationships by display name or logical name.
     */
    public searchRelationships(
        relationships: IRelationshipMetadata[],
        searchTerm: string
    ): IRelationshipMetadata[] {
        const lowerSearch = searchTerm.toLowerCase();
        return relationships.filter(
            r =>
                r.relationshipName.toLowerCase().includes(lowerSearch) ||
                r.relatedEntityDisplayName.toLowerCase().includes(lowerSearch) ||
                r.relatedEntity.toLowerCase().includes(lowerSearch)
        );
    }

    /**
     * Groups relationships by type.
     */
    public groupRelationshipsByType(
        relationships: IRelationshipMetadata[]
    ): Map<RelationshipType, IRelationshipMetadata[]> {
        const grouped = new Map<RelationshipType, IRelationshipMetadata[]>();

        for (const relationship of relationships) {
            const existing = grouped.get(relationship.relationshipType) || [];
            existing.push(relationship);
            grouped.set(relationship.relationshipType, existing);
        }

        return grouped;
    }

    // Private helper methods

    private getWebApi(): WebApiLike {
        if (!this.context) {
            throw new RelationshipServiceError("RelationshipService not initialized. Call initialize() first.");
        }
        return this.context.webAPI;
    }

    private getCachedRelationships(entityName: string): IRelationshipMetadata[] | null {
        const expiresAt = this.cacheExpiresAt.get(entityName);
        if (expiresAt && Date.now() < expiresAt) {
            return this.relationshipCache.get(entityName) || null;
        }
        return null;
    }

    private cacheRelationships(entityName: string, relationships: IRelationshipMetadata[]): void {
        this.relationshipCache.set(entityName, relationships);
        this.cacheExpiresAt.set(entityName, Date.now() + this.cacheTtlMs);
    }

    private async fetchOneToManyRelationships(
        webApi: WebApiLike,
        entityName: string
    ): Promise<IRelationshipMetadata[]> {
        try {
            const query = `?$select=SchemaName,ReferencedEntity,ReferencedAttribute,ReferencingEntity,ReferencingAttribute,IsCustomRelationship,IsValidForAdvancedFind&$filter=ReferencedEntity eq '${entityName}'`;
            const response = await webApi.retrieveMultipleRecords("RelationshipDefinitions", query, 100);

            return response.entities.map(entity => this.mapToRelationshipMetadata(entity, RelationshipType.OneToMany));
        } catch (error) {
            console.warn(`[RelationshipService] Failed to fetch 1:N relationships for ${entityName}:`, error);
            return [];
        }
    }

    private async fetchManyToOneRelationships(
        webApi: WebApiLike,
        entityName: string
    ): Promise<IRelationshipMetadata[]> {
        try {
            const query = `?$select=SchemaName,ReferencedEntity,ReferencedAttribute,ReferencingEntity,ReferencingAttribute,IsCustomRelationship,IsValidForAdvancedFind&$filter=ReferencingEntity eq '${entityName}'`;
            const response = await webApi.retrieveMultipleRecords("RelationshipDefinitions", query, 100);

            return response.entities.map(entity => this.mapToRelationshipMetadata(entity, RelationshipType.ManyToOne));
        } catch (error) {
            console.warn(`[RelationshipService] Failed to fetch N:1 relationships for ${entityName}:`, error);
            return [];
        }
    }

    private async fetchManyToManyRelationships(
        webApi: WebApiLike,
        entityName: string
    ): Promise<IRelationshipMetadata[]> {
        try {
            const query = `?$select=SchemaName,Entity1LogicalName,Entity2LogicalName,IntersectEntityName,IsCustomRelationship,IsValidForAdvancedFind&$filter=(Entity1LogicalName eq '${entityName}' or Entity2LogicalName eq '${entityName}')`;
            const response = await webApi.retrieveMultipleRecords("ManyToManyRelationshipDefinitions", query, 100);

            return response.entities.map(entity => this.mapToManyToManyRelationship(entity, entityName));
        } catch (error) {
            console.warn(`[RelationshipService] Failed to fetch N:N relationships for ${entityName}:`, error);
            return [];
        }
    }

    private mapToRelationshipMetadata(
        entity: ComponentFramework.WebApi.Entity,
        relationshipType: RelationshipType
    ): IRelationshipMetadata {
        const referencedEntity = this.readString(entity, "ReferencedEntity", "");
        const referencingEntity = this.readString(entity, "ReferencingEntity", "");
        const relatedEntity = relationshipType === RelationshipType.OneToMany ? referencingEntity : referencedEntity;

        return {
            relationshipName: this.readString(entity, "SchemaName", ""),
            relatedEntity,
            relatedEntityDisplayName: this.formatDisplayName(relatedEntity),
            relationshipType,
            referencingAttribute: this.readString(entity, "ReferencingAttribute", ""),
            referencingEntity,
            referencedAttribute: this.readString(entity, "ReferencedAttribute", ""),
            referencedEntity,
            isCustomRelationship: this.readBoolean(entity, "IsCustomRelationship", false),
            isValidForRead: this.readBoolean(entity, "IsValidForAdvancedFind", true)
        };
    }

    private mapToManyToManyRelationship(
        entity: ComponentFramework.WebApi.Entity,
        currentEntity: string
    ): IRelationshipMetadata {
        const entity1 = this.readString(entity, "Entity1LogicalName", "");
        const entity2 = this.readString(entity, "Entity2LogicalName", "");
        const relatedEntity = entity1 === currentEntity ? entity2 : entity1;

        return {
            relationshipName: this.readString(entity, "SchemaName", ""),
            relatedEntity,
            relatedEntityDisplayName: this.formatDisplayName(relatedEntity),
            relationshipType: RelationshipType.ManyToMany,
            referencingAttribute: `${currentEntity}id`,
            referencingEntity: currentEntity,
            referencedAttribute: `${relatedEntity}id`,
            referencedEntity: relatedEntity,
            intersectEntity: this.readString(entity, "IntersectEntityName", ""),
            isCustomRelationship: this.readBoolean(entity, "IsCustomRelationship", false),
            isValidForRead: this.readBoolean(entity, "IsValidForAdvancedFind", true)
        };
    }

    private readString(entity: ComponentFramework.WebApi.Entity, key: string, defaultValue: string): string {
        const value = entity[key];
        return typeof value === "string" ? value : defaultValue;
    }

    private readBoolean(entity: ComponentFramework.WebApi.Entity, key: string, defaultValue: boolean): boolean {
        const value = entity[key];
        return typeof value === "boolean" ? value : defaultValue;
    }

    private formatDisplayName(logicalName: string): string {
        // Remove common prefixes
        let displayName = logicalName.replace(/^(brcicls_|new_|cr[0-9a-f]{3}_)/, "");
        
        // Convert to title case with spaces
        displayName = displayName
            .split("_")
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");

        return displayName;
    }
}

// Singleton instance
let relationshipServiceInstance: RelationshipService | null = null;

/**
 * Gets the singleton instance of the RelationshipService.
 */
export function getRelationshipService(): RelationshipService {
    if (!relationshipServiceInstance) {
        relationshipServiceInstance = new RelationshipService();
    }
    return relationshipServiceInstance;
}

/**
 * Resets the singleton instance (useful for testing).
 */
export function resetRelationshipService(): void {
    relationshipServiceInstance = null;
}

// Made with Bob