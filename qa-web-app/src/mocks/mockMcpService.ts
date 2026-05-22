import { IEntityMetadata } from "../types";
import { MCPConnectionError } from "../services/mcpService";
import {
    mockEntities,
    mockScenarioFlags
} from "./mockData";

export interface IMockMcpScenario {
    delayMs?: number;
    forceError?: boolean;
    connected?: boolean;
}

const wait = async (delayMs: number): Promise<void> =>
    new Promise((resolve) => globalThis.setTimeout(resolve, delayMs));

/**
 * Mock MCP service for local development and harness scenarios.
 */
export class MockMcpService {
    private connected = true;
    private scenario: IMockMcpScenario = {
        delayMs: mockScenarioFlags.mcpDelayMs,
        forceError: mockScenarioFlags.forceMcpError,
        connected: true
    };

    public async initialize(_serverUrl: string, _apiKey?: string): Promise<void> {
        await wait(this.scenario.delayMs ?? 0);

        if (this.scenario.forceError) {
            this.connected = false;
            throw new MCPConnectionError("Mock MCP initialization failed.");
        }

        this.connected = this.scenario.connected ?? true;
    }

    public async getSchema(): Promise<IEntityMetadata[]> {
        await wait(this.scenario.delayMs ?? 0);

        if (!this.connected || this.scenario.forceError) {
            throw new MCPConnectionError("Mock MCP schema request failed.");
        }

        return mockEntities;
    }

    public async getEntityMetadata(entityName: string): Promise<IEntityMetadata> {
        const schema = await this.getSchema();
        const entity = schema.find((item) => item.logicalName === entityName);

        if (!entity) {
            throw new Error(`Mock MCP entity not found: ${entityName}`);
        }

        return entity;
    }

    public async refreshSchema(): Promise<void> {
        await wait(this.scenario.delayMs ?? 0);

        if (this.scenario.forceError) {
            throw new MCPConnectionError("Mock MCP refresh failed.");
        }
    }

    public isConnected(): boolean {
        return this.connected;
    }

    public setScenario(nextScenario: IMockMcpScenario): void {
        this.scenario = {
            ...this.scenario,
            ...nextScenario
        };

        if (typeof nextScenario.connected === "boolean") {
            this.connected = nextScenario.connected;
        }
    }

    public reset(): void {
        this.connected = true;
        this.scenario = {
            delayMs: mockScenarioFlags.mcpDelayMs,
            forceError: false,
            connected: true
        };
    }
}

export const mockMcpService = new MockMcpService();

// Made with Bob