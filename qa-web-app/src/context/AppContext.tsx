import * as React from "react";

import {
    IEntityMetadata,
    IQueryDefinition,
    ISecurityContext
} from "../types";

export interface IAppState {
    entities: IEntityMetadata[];
    selectedEntity: IEntityMetadata | null;
    query: IQueryDefinition | null;
    results: Record<string, unknown>[];
    loading: boolean;
    error: Error | null;
    securityContext: ISecurityContext | null;
    mcpConnected: boolean;
}

export interface IAppContextValue extends IAppState {
    setEntities: (entities: IEntityMetadata[]) => void;
    setSelectedEntity: (entity: IEntityMetadata | null) => void;
    updateQuery: (query: IQueryDefinition) => void;
    executeQuery: () => Promise<void>;
    clearResults: () => void;
    setError: (error: Error | null) => void;
    clearError: () => void;
    setSecurityContext: (securityContext: ISecurityContext | null) => void;
    setMcpConnected: (connected: boolean) => void;
    setLoading: (loading: boolean) => void;
    setResults: (results: Record<string, unknown>[]) => void;
}

const defaultAsync = async (): Promise<void> => undefined;

export const AppContext = React.createContext<IAppContextValue>({
    entities: [],
    selectedEntity: null,
    query: null,
    results: [],
    loading: false,
    error: null,
    securityContext: null,
    mcpConnected: false,
    setEntities: () => undefined,
    setSelectedEntity: () => undefined,
    updateQuery: () => undefined,
    executeQuery: defaultAsync,
    clearResults: () => undefined,
    setError: () => undefined,
    clearError: () => undefined,
    setSecurityContext: () => undefined,
    setMcpConnected: () => undefined,
    setLoading: () => undefined,
    setResults: () => undefined
});

export interface IAppProviderProps {
    value: IAppContextValue;
    children: React.ReactNode;
}

/**
 * Provides the shared application state container for the Advanced Find experience.
 */
export const AppProvider: React.FC<IAppProviderProps> = ({ value, children }) => {
    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

/**
 * Returns the current application context value.
 */
export function useAppContext(): IAppContextValue {
    return React.useContext(AppContext);
}

// Made with Bob