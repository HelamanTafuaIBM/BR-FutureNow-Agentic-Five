import * as fileDownload from "./fileDownload";
import {
    parseImportedQueries,
    serializeQueries,
    validateImportedQueries
} from "./queryImportExport";
import { mockQueryDefinition } from "../mocks/mockData";
import { ISavedQuery } from "../types/savedQuery";

jest.mock("./fileDownload");

describe("queryImportExport", () => {
    const downloadJsonMock = fileDownload.downloadJson as jest.MockedFunction<typeof fileDownload.downloadJson>;

    const sampleQuery: ISavedQuery = {
        id: "saved-query-1",
        name: "Recent Payments",
        description: "Payment review query",
        entityName: "payments",
        query: mockQueryDefinition,
        fetchXml: "<fetch />",
        createdBy: "user-1",
        createdOn: new Date("2026-05-22T00:00:00.000Z"),
        modifiedBy: "user-1",
        modifiedOn: new Date("2026-05-22T00:00:00.000Z"),
        isPublic: true,
        isTemplate: false,
        category: "Finance"
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("serializes saved queries to versioned JSON", () => {
        const content = serializeQueries([sampleQuery]);
        const parsed = JSON.parse(content) as { version: string; queries: ISavedQuery[] };

        expect(parsed.version).toBe("1.0.0");
        expect(parsed.queries).toHaveLength(1);
        expect(parsed.queries[0].name).toBe("Recent Payments");
    });

    it("parses imported query payloads", () => {
        const content = serializeQueries([sampleQuery]);
        const result = parseImportedQueries(content);

        expect(result.isValid).toBe(true);
        expect(result.value?.queries[0].createdOn).toBeInstanceOf(Date);
    });

    it("rejects invalid versions", () => {
        const result = validateImportedQueries({
            version: "2.0.0",
            exportedOn: new Date().toISOString(),
            queries: [sampleQuery]
        });

        expect(result.isValid).toBe(false);
        expect(result.errors[0]).toContain("Unsupported query export version");
    });

    it("rejects malformed JSON", () => {
        const result = parseImportedQueries("{not-json");
        expect(result.isValid).toBe(false);
        expect(result.errors[0].length).toBeGreaterThan(0);
    });

    it("can invoke JSON download", () => {
        const content = serializeQueries([sampleQuery]);
        fileDownload.downloadJson(content, "queries");

        expect(downloadJsonMock).toHaveBeenCalledWith(content, "queries");
    });
});

// Made with Bob
