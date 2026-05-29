import {
    IApiHealthResponse,
    IApiSchemaResponse,
    IExecuteQueryRequest,
    IQueryExecutionResult
} from "../types";
import { executeQuery, getHealth, getSchema } from "../api/mockApi";

export class MockDataverseServer {
    public async health(): Promise<IApiHealthResponse> {
        return getHealth();
    }

    public async schema(): Promise<IApiSchemaResponse> {
        return getSchema();
    }

    public async runQuery(request: IExecuteQueryRequest): Promise<IQueryExecutionResult> {
        return executeQuery(request);
    }
}

export const mockDataverseServer = new MockDataverseServer();

// Made with Bob
