/**
 * Relationship types for Advanced Find link-entity support.
 * Defines metadata and structures for querying related entities.
 */

import { IQueryGroup } from './index';

/**
 * Relationship type enumeration matching Dataverse relationship types.
 */
export enum RelationshipType {
    OneToMany = '1:N',
    ManyToOne = 'N:1',
    ManyToMany = 'N:N'
}

/**
 * Link type for FetchXML link-entity joins.
 */
export enum LinkType {
    Inner = 'inner',
    Outer = 'outer'
}

/**
 * Represents metadata for a Dataverse entity relationship.
 */
export interface IRelationshipMetadata {
    /**
     * Unique relationship schema name.
     */
    relationshipName: string;
    
    /**
     * Logical name of the related entity.
     */
    relatedEntity: string;
    
    /**
     * Display name of the related entity.
     */
    relatedEntityDisplayName: string;
    
    /**
     * Type of relationship (1:N, N:1, N:N).
     */
    relationshipType: RelationshipType;
    
    /**
     * Attribute in the referencing entity (child).
     */
    referencingAttribute: string;
    
    /**
     * Entity that contains the referencing attribute.
     */
    referencingEntity: string;
    
    /**
     * Attribute in the referenced entity (parent).
     */
    referencedAttribute: string;
    
    /**
     * Entity that contains the referenced attribute.
     */
    referencedEntity: string;
    
    /**
     * Intersect entity name for N:N relationships.
     */
    intersectEntity?: string;
    
    /**
     * Indicates whether this is a custom relationship.
     */
    isCustomRelationship: boolean;
    
    /**
     * Indicates whether the relationship is valid for read operations.
     */
    isValidForRead: boolean;
}

/**
 * Represents a link-entity in a FetchXML query.
 * Supports nested link-entities for multi-level relationships.
 */
export interface ILinkEntity {
    /**
     * Unique identifier for this link-entity.
     */
    id: string;
    
    /**
     * Logical name of the related entity.
     */
    name: string;
    
    /**
     * Attribute in the related entity to join from.
     */
    from: string;
    
    /**
     * Attribute in the parent entity to join to.
     */
    to: string;
    
    /**
     * Join type (inner or outer).
     */
    linkType: LinkType;
    
    /**
     * Alias for the link-entity (used in FetchXML and results).
     */
    alias: string;
    
    /**
     * Relationship metadata for this link.
     */
    relationship: IRelationshipMetadata;
    
    /**
     * Attributes to retrieve from the related entity.
     */
    attributes: string[];
    
    /**
     * Filter conditions on the related entity.
     */
    filter?: IQueryGroup;
    
    /**
     * Nested link-entities (for multi-level relationships).
     */
    linkEntities?: ILinkEntity[];
    
    /**
     * Nesting depth level (0 = direct child of primary entity).
     */
    depth: number;
    
    /**
     * Display name of the related entity.
     */
    displayName: string;
}

/**
 * Represents a relationship path for multi-level queries.
 */
export interface IRelationshipPath {
    /**
     * Array of relationship names forming the path.
     */
    relationships: string[];
    
    /**
     * Array of entity names in the path.
     */
    entities: string[];
    
    /**
     * Display label for the path (e.g., "Client > Appointment > Work Order").
     */
    displayPath: string;
    
    /**
     * Total depth of the path.
     */
    depth: number;
}

/**
 * Configuration for link-entity builder UI.
 */
export interface ILinkEntityConfig {
    /**
     * Maximum nesting depth allowed (default: 3).
     */
    maxDepth: number;
    
    /**
     * Maximum number of link-entities allowed (default: 10).
     */
    maxLinkEntities: number;
    
    /**
     * Whether to show performance warnings.
     */
    showPerformanceWarnings: boolean;
    
    /**
     * Whether to allow outer joins.
     */
    allowOuterJoins: boolean;
}

/**
 * Result of relationship validation.
 */
export interface IRelationshipValidationResult {
    /**
     * Whether the relationship configuration is valid.
     */
    isValid: boolean;
    
    /**
     * Validation error messages.
     */
    errors: string[];
    
    /**
     * Validation warning messages.
     */
    warnings: string[];
}

/**
 * Helper function to generate a unique alias for a link-entity.
 */
export function generateLinkEntityAlias(entityName: string, depth: number, index: number): string {
    const shortName = entityName.replace(/^brcicls_/, '').substring(0, 8);
    return `${shortName}_${depth}_${index}`;
}

/**
 * Helper function to validate link-entity depth.
 */
export function validateLinkEntityDepth(linkEntity: ILinkEntity, maxDepth: number): IRelationshipValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    if (linkEntity.depth > maxDepth) {
        errors.push(`Link-entity depth ${linkEntity.depth} exceeds maximum allowed depth of ${maxDepth}.`);
    }
    
    if (linkEntity.depth >= maxDepth - 1) {
        warnings.push(`Approaching maximum nesting depth. Deep queries may impact performance.`);
    }
    
    // Recursively validate nested link-entities
    if (linkEntity.linkEntities && linkEntity.linkEntities.length > 0) {
        for (const nested of linkEntity.linkEntities) {
            const nestedResult = validateLinkEntityDepth(nested, maxDepth);
            errors.push(...nestedResult.errors);
            warnings.push(...nestedResult.warnings);
        }
    }
    
    return {
        isValid: errors.length === 0,
        errors,
        warnings
    };
}

/**
 * Helper function to count total link-entities in a query.
 */
export function countLinkEntities(linkEntities: ILinkEntity[]): number {
    let count = linkEntities.length;
    
    for (const linkEntity of linkEntities) {
        if (linkEntity.linkEntities && linkEntity.linkEntities.length > 0) {
            count += countLinkEntities(linkEntity.linkEntities);
        }
    }
    
    return count;
}

/**
 * Helper function to build a relationship path display string.
 */
export function buildRelationshipPath(linkEntity: ILinkEntity, parentPath: string = ''): string {
    const currentPath = parentPath 
        ? `${parentPath} > ${linkEntity.displayName}`
        : linkEntity.displayName;
    
    return currentPath;
}

/**
 * Helper function to check if a relationship is self-referencing.
 */
export function isSelfReferencingRelationship(relationship: IRelationshipMetadata): boolean {
    return relationship.referencingEntity === relationship.referencedEntity;
}

// Made with Bob