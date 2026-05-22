import {
    IAttributeMetadata,
    IEntityMetadata,
    ISecurityContext,
    PrivilegeDepth,
    PrivilegeType
} from "../types";

const privilegeDepthOrder: Record<PrivilegeDepth, number> = {
    [PrivilegeDepth.Basic]: 1,
    [PrivilegeDepth.Local]: 2,
    [PrivilegeDepth.Deep]: 3,
    [PrivilegeDepth.Global]: 4
};

const privilegeCache = new WeakMap<ISecurityContext, Map<string, PrivilegeDepth | null>>();
const attributeCache = new WeakMap<ISecurityContext, Map<string, boolean>>();

function normalize(value: string): string {
    return value.trim().toLowerCase();
}

function getPrivilegeCache(context: ISecurityContext): Map<string, PrivilegeDepth | null> {
    const existing = privilegeCache.get(context);

    if (existing) {
        return existing;
    }

    const next = new Map<string, PrivilegeDepth | null>();
    privilegeCache.set(context, next);
    return next;
}

function getAttributeCache(context: ISecurityContext): Map<string, boolean> {
    const existing = attributeCache.get(context);

    if (existing) {
        return existing;
    }

    const next = new Map<string, boolean>();
    attributeCache.set(context, next);
    return next;
}

function buildPrivilegeCacheKey(entityName: string, privilegeType: PrivilegeType): string {
    return `${normalize(entityName)}:${privilegeType}`;
}

function buildAttributeCacheKey(entityName: string, attributeName: string): string {
    return `${normalize(entityName)}:${normalize(attributeName)}`;
}

function compareDepth(left: PrivilegeDepth, right: PrivilegeDepth): number {
    return privilegeDepthOrder[left] - privilegeDepthOrder[right];
}

function privilegeMatchesEntity(
    privilegeName: string,
    entityName: string,
    privilegeType: PrivilegeType
): boolean {
    const normalizedPrivilegeName = normalize(privilegeName);
    const normalizedEntityName = normalize(entityName);
    const privilegePrefix = `prv${privilegeType.toLowerCase()}${normalizedEntityName}`;

    return normalizedPrivilegeName === normalizedEntityName ||
        normalizedPrivilegeName.endsWith(`:${normalizedEntityName}`) ||
        normalizedPrivilegeName.includes(`_${normalizedEntityName}`) ||
        normalizedPrivilegeName.includes(normalizedEntityName) ||
        normalizedPrivilegeName.includes(privilegePrefix);
}

function getSecuredAttributeNames(context: ISecurityContext): Set<string> {
    return new Set(
        context.fieldSecurityProfiles.flatMap((profile) =>
            profile.securedAttributes.map((attributeName) => normalize(attributeName))
        )
    );
}

/**
 * Returns the strongest privilege depth found for the given entity and privilege type.
 */
export function getEntityPrivilegeDepth(
    entityName: string,
    privilegeType: PrivilegeType,
    context: ISecurityContext
): PrivilegeDepth | null {
    const cache = getPrivilegeCache(context);
    const cacheKey = buildPrivilegeCacheKey(entityName, privilegeType);

    if (cache.has(cacheKey)) {
        return cache.get(cacheKey) ?? null;
    }

    const matchingDepths = context.roles
        .flatMap((role) => role.privileges)
        .filter((privilege) => privilege.privilegeType === privilegeType)
        .filter((privilege) => privilegeMatchesEntity(privilege.privilegeName, entityName, privilegeType))
        .map((privilege) => privilege.depth);

    const strongestDepth = matchingDepths.length === 0
        ? null
        : matchingDepths.reduce<PrivilegeDepth>((strongest, current) => {
            return compareDepth(current, strongest) > 0 ? current : strongest;
        }, matchingDepths[0]);

    cache.set(cacheKey, strongestDepth);
    return strongestDepth;
}

/**
 * Checks whether the user has the requested entity privilege at the specified minimum depth.
 */
export function hasEntityPrivilege(
    entityName: string,
    privilegeType: PrivilegeType,
    depth: PrivilegeDepth,
    context: ISecurityContext
): boolean {
    const actualDepth = getEntityPrivilegeDepth(entityName, privilegeType, context);

    if (!actualDepth) {
        return false;
    }

    return compareDepth(actualDepth, depth) >= 0;
}

/**
 * Determines whether the user can read the specified entity.
 */
export function canReadEntity(entityName: string, context: ISecurityContext): boolean {
    return hasEntityPrivilege(entityName, PrivilegeType.Read, PrivilegeDepth.Basic, context);
}

/**
 * Determines whether the user can read the specified attribute.
 */
export function hasAttributePrivilege(
    entityName: string,
    attributeName: string,
    context: ISecurityContext,
    attributeMetadata?: IAttributeMetadata
): boolean {
    const cache = getAttributeCache(context);
    const cacheKey = buildAttributeCacheKey(entityName, attributeName);

    if (cache.has(cacheKey)) {
        return cache.get(cacheKey) ?? false;
    }

    const canRead = canReadEntity(entityName, context) &&
        (attributeMetadata ? attributeMetadata.isValidForRead : true) &&
        (
            !attributeMetadata?.isSecured ||
            getSecuredAttributeNames(context).has(normalize(attributeName))
        );

    cache.set(cacheKey, canRead);
    return canRead;
}

/**
 * Determines whether the user can read the specified attribute using entity metadata when available.
 */
export function canReadAttribute(
    entityName: string,
    attributeName: string,
    context: ISecurityContext,
    entityMetadata?: IEntityMetadata
): boolean {
    const attributeMetadata = entityMetadata?.attributes.find(
        (attribute) => normalize(attribute.logicalName) === normalize(attributeName)
    );

    return hasAttributePrivilege(entityName, attributeName, context, attributeMetadata);
}

/**
 * Clears memoized privilege and attribute checks for the provided context.
 */
export function clearPrivilegeCheckerCache(context?: ISecurityContext): void {
    if (!context) {
        return;
    }

    privilegeCache.delete(context);
    attributeCache.delete(context);
}

// Made with Bob
