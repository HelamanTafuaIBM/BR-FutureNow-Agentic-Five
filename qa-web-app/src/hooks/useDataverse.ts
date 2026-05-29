import * as React from "react";

import type { IInputs } from "../../AdvancedFind/generated/ManifestTypes";
import {
    IEntityMetadata,
    IQueryDefinition,
    ISecurityContext
} from "../types";
import { dataverseService } from "../services/dataverseService";
import { mockDataverseService } from "../mocks/mockDataverseService";
import { securityService } from "../services/securityService";
import { appConfig } from "../config/config";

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

    // Use mock service in development mode
    const service = appConfig.useMocks ? mockDataverseService : dataverseService;

    const initialize = React.useCallback((context: ComponentFramework.Context<IInputs>) => {
        if (!appConfig.useMocks) {
            dataverseService.initialize(context);
        }
        securityService.initialize(context);
    }, []);

    const executeQuery = React.useCallback(async (query: IQueryDefinition): Promise<Record<string, unknown>[]> => {
        setLoading(true);
        setError(null);

        try {
            return await service.executeQuery(query);
        } catch (serviceError) {
            const nextError = serviceError instanceof Error ? serviceError : new Error("Dataverse query failed.");
            setError(nextError);
            throw nextError;
        } finally {
            setLoading(false);
        }
    }, [service]);

    const getEntityMetadata = React.useCallback(async (entityName: string): Promise<IEntityMetadata> => {
        setLoading(true);
        setError(null);

        try {
            return await service.getEntityMetadata(entityName);
        } catch (serviceError) {
            const nextError = serviceError instanceof Error ? serviceError : new Error("Failed to load entity metadata.");
            setError(nextError);
            throw nextError;
        } finally {
            setLoading(false);
        }
    }, [service]);

    const getUserSecurityContext = React.useCallback(async (forceRefresh = false): Promise<ISecurityContext> => {
        setLoading(true);
        setError(null);

        try {
            if (appConfig.useMocks) {
                return await service.getUserSecurityContext();
            }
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
    }, [service]);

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