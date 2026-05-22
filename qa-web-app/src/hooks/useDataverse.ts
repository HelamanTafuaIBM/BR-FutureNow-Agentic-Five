import * as React from "react";

import type { IInputs } from "../../AdvancedFind/generated/ManifestTypes";
import {
    IEntityMetadata,
    IQueryDefinition,
    ISecurityContext
} from "../types";
import { dataverseService } from "../services/dataverseService";
import { securityService } from "../services/securityService";

export interface IUseDataverseResult {
    loading: boolean;
    error: Error | null;
    initialize: (context: ComponentFramework.Context<IInputs>) => void;
    executeQuery: (query: IQueryDefinition) => Promise<Record<string, unknown>[]>;
    getEntityMetadata: (entityName: string) => Promise<IEntityMetadata>;
    getUserSecurityContext: (forceRefresh?: boolean) => Promise<ISecurityContext>;
    clearError: () => void;
}

/**
 * React hook wrapper for Dataverse service operations.
 */
export function useDataverse(): IUseDataverseResult {
    const [loading, setLoading] = React.useState<boolean>(false);
    const [error, setError] = React.useState<Error | null>(null);

    const initialize = React.useCallback((context: ComponentFramework.Context<IInputs>) => {
        dataverseService.initialize(context);
        securityService.initialize(context);
    }, []);

    const executeQuery = React.useCallback(async (query: IQueryDefinition): Promise<Record<string, unknown>[]> => {
        setLoading(true);
        setError(null);

        try {
            return await dataverseService.executeQuery(query);
        } catch (serviceError) {
            const nextError = serviceError instanceof Error ? serviceError : new Error("Dataverse query failed.");
            setError(nextError);
            throw nextError;
        } finally {
            setLoading(false);
        }
    }, []);

    const getEntityMetadata = React.useCallback(async (entityName: string): Promise<IEntityMetadata> => {
        setLoading(true);
        setError(null);

        try {
            return await dataverseService.getEntityMetadata(entityName);
        } catch (serviceError) {
            const nextError = serviceError instanceof Error ? serviceError : new Error("Failed to load entity metadata.");
            setError(nextError);
            throw nextError;
        } finally {
            setLoading(false);
        }
    }, []);

    const getUserSecurityContext = React.useCallback(async (forceRefresh = false): Promise<ISecurityContext> => {
        setLoading(true);
        setError(null);

        try {
            return forceRefresh
                ? await securityService.refreshSecurityContext()
                : await securityService.getSecurityContext();
        } catch (serviceError) {
            const nextError = serviceError instanceof Error ? serviceError : new Error("Failed to load security context.");
            setError(nextError);
            throw nextError;
        } finally {
            setLoading(false);
        }
    }, []);

    const clearError = React.useCallback(() => {
        setError(null);
    }, []);

    return {
        loading,
        error,
        initialize,
        executeQuery,
        getEntityMetadata,
        getUserSecurityContext,
        clearError
    };
}

// Made with Bob