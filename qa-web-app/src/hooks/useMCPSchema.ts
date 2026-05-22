import * as React from "react";

import { IEntityMetadata } from "../types";
import { MCPService } from "../services/mcpService";

export interface IUseMCPSchemaResult {
    entities: IEntityMetadata[];
    loading: boolean;
    error: Error | null;
    connected: boolean;
    initialize: (serverUrl: string, apiKey?: string) => Promise<void>;
    refresh: () => Promise<void>;
    getEntityMetadata: (entityName: string) => Promise<IEntityMetadata>;
    clearError: () => void;
}

/**
 * React hook wrapper for MCP schema operations.
 */
export function useMCPSchema(): IUseMCPSchemaResult {
    const service = React.useMemo(() => MCPService.getInstance(), []);
    const [entities, setEntities] = React.useState<IEntityMetadata[]>([]);
    const [loading, setLoading] = React.useState<boolean>(false);
    const [error, setError] = React.useState<Error | null>(null);
    const [connected, setConnected] = React.useState<boolean>(service.isConnected());

    const initialize = React.useCallback(async (serverUrl: string, apiKey?: string): Promise<void> => {
        setLoading(true);
        setError(null);

        try {
            await service.initialize(serverUrl, apiKey);
            const schema = await service.getSchema();
            setEntities(schema);
            setConnected(service.isConnected());
        } catch (serviceError) {
            const nextError = serviceError instanceof Error ? serviceError : new Error("Failed to initialize MCP schema service.");
            setError(nextError);
            setConnected(false);
            throw nextError;
        } finally {
            setLoading(false);
        }
    }, [service]);

    const refresh = React.useCallback(async (): Promise<void> => {
        setLoading(true);
        setError(null);

        try {
            await service.refreshSchema();
            const schema = await service.getSchema();
            setEntities(schema);
            setConnected(service.isConnected());
        } catch (serviceError) {
            const nextError = serviceError instanceof Error ? serviceError : new Error("Failed to refresh MCP schema.");
            setError(nextError);
            setConnected(false);
            throw nextError;
        } finally {
            setLoading(false);
        }
    }, [service]);

    const getEntityMetadata = React.useCallback(async (entityName: string): Promise<IEntityMetadata> => {
        setLoading(true);
        setError(null);

        try {
            const entity = await service.getEntityMetadata(entityName);
            setConnected(service.isConnected());
            return entity;
        } catch (serviceError) {
            const nextError = serviceError instanceof Error ? serviceError : new Error("Failed to load MCP entity metadata.");
            setError(nextError);
            setConnected(false);
            throw nextError;
        } finally {
            setLoading(false);
        }
    }, [service]);

    const clearError = React.useCallback(() => {
        setError(null);
    }, []);

    return {
        entities,
        loading,
        error,
        connected,
        initialize,
        refresh,
        getEntityMetadata,
        clearError
    };
}

// Made with Bob