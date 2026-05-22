import { AttributeType, RequirementLevel } from "../types";
import { MCPConnectionError, MCPSchemaError, MCPService } from "./mcpService";

type MockResponseInit = {
    ok: boolean;
    status: number;
    body: unknown;
};

const createResponse = (init: MockResponseInit): Response =>
    ({
        ok: init.ok,
        status: init.status,
        json: async () => init.body
    } as Response);

describe("MCPService", () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
        jest.restoreAllMocks();
        MCPService.getInstance().invalidateCache();
    });

    afterEach(() => {
        global.fetch = originalFetch;
        MCPService.getInstance().invalidateCache();
    });

    it("loads schema from the MCP server", async () => {
        const service = MCPService.getInstance();
        global.fetch = jest
            .fn()
            .mockResolvedValueOnce(
                createResponse({
                    ok: true,
                    status: 200,
                    body: { status: "healthy" }
                })
            )
            .mockResolvedValueOnce(
                createResponse({
                    ok: true,
                    status: 200,
                    body: {
                        dataset: [
                            {
                                name: "Clients",
                                alternateName: "Clients",
                                variableMeasured: [
                                    {
                                        propertyID: "brcicls_name",
                                        alternateName: "Client Name",
                                        dataType: "string",
                                        valueRequired: true
                                    }
                                ]
                            }
                        ]
                    }
                })
            );

        await service.initialize("https://example.com/mcp");
        const schema = await service.getSchema();

        expect(schema).toHaveLength(1);
        expect(schema[0].logicalName).toBe("Clients");
        expect(schema[0].attributes[0].attributeType).toBe(AttributeType.String);
        expect(schema[0].attributes[0].requiredLevel).toBe(RequirementLevel.ApplicationRequired);
    });

    it("falls back to cached schema after a connection failure", async () => {
        const service = MCPService.getInstance();
        global.fetch = jest
            .fn()
            .mockResolvedValueOnce(
                createResponse({
                    ok: true,
                    status: 200,
                    body: { status: "healthy" }
                })
            )
            .mockResolvedValueOnce(
                createResponse({
                    ok: true,
                    status: 200,
                    body: {
                        dataset: [
                            {
                                name: "Appointments",
                                variableMeasured: [
                                    {
                                        propertyID: "brcicls_subject",
                                        dataType: "string",
                                        valueRequired: false
                                    }
                                ]
                            }
                        ]
                    }
                })
            );

        await service.initialize("https://example.com/mcp");
        const firstSchema = await service.getSchema();

        global.fetch = jest.fn().mockRejectedValue(new Error("Network error"));
        const secondSchema = await service.getSchema();

        expect(secondSchema).toEqual(firstSchema);
    });

    it("throws schema error for invalid MCP schema payload", async () => {
        const service = MCPService.getInstance();
        global.fetch = jest
            .fn()
            .mockResolvedValueOnce(
                createResponse({
                    ok: true,
                    status: 200,
                    body: { status: "healthy" }
                })
            )
            .mockResolvedValueOnce(
                createResponse({
                    ok: true,
                    status: 200,
                    body: {
                        invalid: true
                    }
                })
            );

        await service.initialize("https://example.com/mcp");

        await expect(service.getSchema()).rejects.toBeInstanceOf(MCPSchemaError);
    });

    it("throws connection error when initialize health check fails", async () => {
        const service = MCPService.getInstance();
        global.fetch = jest.fn().mockRejectedValue(new Error("Unavailable"));

        await expect(service.initialize("https://example.com/mcp")).rejects.toBeInstanceOf(
            MCPConnectionError
        );
    });
});

// Made with Bob
