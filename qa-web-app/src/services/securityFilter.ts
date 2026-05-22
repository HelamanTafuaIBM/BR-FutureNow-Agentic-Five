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
    getEntityPrivilegeDepth as resolveEntityPrivilegeDepth,
    hasEntityPrivilege as checkEntityPrivilege
} from "../utils/privilegeChecker";

/**
 * Filters entities to those with at least read privilege.
 */
export function filterEntitiesByPrivilege(
    entities: IEntityMetadata[],
    context: ISecurityContext
): IEntityMetadata[] {
    return entities.filter((entity) => canReadEntity(entity.logicalName, context));
}

/**
 * Prompt 8 alias for read-specific entity filtering.
 */
export function filterEntitiesByReadPrivilege(
    entities: IEntityMetadata[],
    context: ISecurityContext
): IEntityMetadata[] {
    return filterEntitiesByPrivilege(entities, context);
}

/**
 * Filters attributes based on readable field security.
 */
export function filterAttributesBySecurity(
    attributes: IAttributeMetadata[],
    context: ISecurityContext,
    entityName = ""
): IAttributeMetadata[] {
    return attributes.filter((attribute) => {
        return canReadAttribute(entityName, attribute.logicalName, context, {
            logicalName: entityName,
            displayName: entityName,
            primaryIdAttribute: "",
            primaryNameAttribute: "",
            attributes,
            isCustomEntity: false,
            objectTypeCode: 0
        });
    });
}

/**
 * Determines whether the user can read the specified entity.
 */
export function hasEntityReadPrivilege(entityName: string, context: ISecurityContext): boolean {
    return canReadEntity(entityName, context);
}

/**
 * Generic privilege helper for Prompt 8 role-aware filtering.
 */
export function hasEntityPrivilege(
    entityName: string,
    privilegeType: PrivilegeType,
    context: ISecurityContext
): boolean {
    return checkEntityPrivilege(entityName, privilegeType, PrivilegeDepth.Basic, context);
}

/**
 * Returns the strongest privilege depth found for an entity and privilege type.
 */
export function getEntityPrivilegeDepth(
    entityName: string,
    context: ISecurityContext,
    privilegeType: PrivilegeType = PrivilegeType.Read
): PrivilegeDepth | null {
    return resolveEntityPrivilegeDepth(entityName, privilegeType, context);
}

// Made with Bob
