import * as React from "react";

import {
    IAttributeMetadata,
    IEntityMetadata,
    ISecurityContext
} from "../types";
import {
    filterAttributesBySecurity,
    filterEntitiesByPrivilege,
    hasEntityReadPrivilege
} from "../services/securityFilter";
import { securityService } from "../services/securityService";
import { appConfig } from "../config/config";
import { getMockSecurityContext } from "../config/mockSecurityConfig";

export interface IUseSecurityFilterResult {
    securityContext: ISecurityContext | null;
    setSecurityContext: (context: ISecurityContext | null) => void;
    filterEntities: (entities: IEntityMetadata[]) => IEntityMetadata[];
    filterAttributes: (attributes: IAttributeMetadata[], entityName?: string) => IAttributeMetadata[];
    canReadEntity: (entityName: string) => boolean;
    refreshSecurityContext: () => Promise<ISecurityContext>;
}

/**
 * Memoizes security-aware filtering helpers for entities and attributes.
 */
export function useSecurityFilter(initialContext: ISecurityContext | null = null): IUseSecurityFilterResult {
    const [securityContext, setSecurityContext] = React.useState<ISecurityContext | null>(initialContext);

    const filterEntities = React.useCallback((entities: IEntityMetadata[]): IEntityMetadata[] => {
        if (!securityContext) {
            return entities;
        }

        return filterEntitiesByPrivilege(entities, securityContext);
    }, [securityContext]);

    const filterAttributes = React.useCallback((attributes: IAttributeMetadata[], entityName = ""): IAttributeMetadata[] => {
        if (!securityContext) {
            return attributes.filter((attribute) => attribute.isValidForRead);
        }

        return filterAttributesBySecurity(attributes, securityContext, entityName)
            .filter((attribute) => attribute.isValidForRead);
    }, [securityContext]);

    const canReadEntity = React.useCallback((entityName: string): boolean => {
        if (!securityContext) {
            return true;
        }

        return hasEntityReadPrivilege(entityName, securityContext);
    }, [securityContext]);

    const refreshSecurityContext = React.useCallback(async (): Promise<ISecurityContext> => {
        // In mock mode, just return the mock security context
        if (appConfig.useMocks) {
            const mockContext = getMockSecurityContext();
            setSecurityContext(mockContext);
            return mockContext;
        }

        const nextContext = await securityService.refreshSecurityContext();
        setSecurityContext(nextContext);
        return nextContext;
    }, []);

    return {
        securityContext,
        setSecurityContext,
        filterEntities,
        filterAttributes,
        canReadEntity,
        refreshSecurityContext
    };
}

// Made with Bob