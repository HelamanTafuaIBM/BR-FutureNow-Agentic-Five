import {
    IApiHealthResponse,
    IApiSchemaResponse,
    IExecuteQueryRequest,
    IQueryExecutionResult
} from "../types";
import * as mockApi from "./mockApi";
import * as dataverseApi from "./dataverseApi";

export interface IStandaloneApi {
    getHealth: () => Promise<IApiHealthResponse>;
    getSchema: () => Promise<IApiSchemaResponse>;
    executeQuery: (request: IExecuteQueryRequest) => Promise<IQueryExecutionResult>;
    isUsingMockData: () => boolean;
    setAuthStatus: (isConfigured: boolean, isAuthenticated: boolean) => void;
}

/**
 * Track authentication status
 */
let authConfigured = false;
let userAuthenticated = false;

/**
 * Determine if we should use mock data or real Dataverse API
 */
function shouldUseMockData(): boolean {
    // Use mock data if auth is not configured or user is not authenticated
    return !authConfigured || !userAuthenticated;
}

/**
 * Unified API that switches between mock and real Dataverse based on authentication
 */
export const standaloneApi: IStandaloneApi = {
    getHealth: async () => {
        if (shouldUseMockData()) {
            return mockApi.getHealth();
        }
        return dataverseApi.getHealth();
    },
    
    getSchema: async () => {
        if (shouldUseMockData()) {
            return mockApi.getSchema();
        }
        return dataverseApi.getSchema();
    },
    
    executeQuery: async (request: IExecuteQueryRequest) => {
        if (shouldUseMockData()) {
            return mockApi.executeQuery(request);
        }
        return dataverseApi.executeQuery(request);
    },
    
    isUsingMockData: () => shouldUseMockData(),
    
    setAuthStatus: (isConfigured: boolean, isAuthenticated: boolean) => {
        authConfigured = isConfigured;
        userAuthenticated = isAuthenticated;
    },
};

// Made with Bob
