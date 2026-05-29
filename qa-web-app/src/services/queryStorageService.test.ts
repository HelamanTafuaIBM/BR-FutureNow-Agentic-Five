import { QueryStorageService } from "./queryStorageService";
import { mockQueryDefinition } from "../mocks/mockData";
import { ISavedQuery, QueryCategory } from "../types/savedQuery";

describe("QueryStorageService", () => {
    let service: QueryStorageService;

    const buildSavedQuery = (overrides: Partial<ISavedQuery> = {}): ISavedQuery => ({
        id: "",
        name: "Pending Appointments",
        description: "Appointments awaiting payment",
        entityName: "appointments",
        query: mockQueryDefinition,
        fetchXml: "<fetch />",
        createdBy: "user-1",
        createdOn: new Date("2026-05-22T12:00:00.000Z"),
        modifiedBy: "user-1",
        modifiedOn: new Date("2026-05-22T12:00:00.000Z"),
        isPublic: false,
        isTemplate: false,
        category: QueryCategory.Service,
        ...overrides
    });

    beforeEach(() => {
        window.localStorage.clear();
        service = new QueryStorageService();
    });

    it("saves and loads a query", async () => {
        const id = await service.saveQuery(buildSavedQuery());
        const loaded = await service.loadQuery(id);

        expect(loaded.id).toBe(id);
        expect(loaded.name).toBe("Pending Appointments");
        expect(loaded.query.entityName).toBe("appointments");
    });

    it("updates an existing query", async () => {
        const id = await service.saveQuery(buildSavedQuery());
        await service.updateQuery(id, { name: "Updated Query", isPublic: true });

        const loaded = await service.loadQuery(id);
        expect(loaded.name).toBe("Updated Query");
        expect(loaded.isPublic).toBe(true);
    });

    it("deletes a saved query", async () => {
        const id = await service.saveQuery(buildSavedQuery());
        await service.deleteQuery(id);

        await expect(service.loadQuery(id)).rejects.toThrow(`Saved query "${id}" was not found.`);
    });

    it("shares a query with target users", async () => {
        const id = await service.saveQuery(buildSavedQuery());
        await service.shareQuery(id, ["user-2", "user-3"]);

        const loaded = await service.loadQuery(id);
        expect(loaded.isPublic).toBe(true);
        expect(loaded.shares).toHaveLength(2);
    });

    it("records recent query history and limits to twenty entries", async () => {
        for (let index = 0; index < 25; index += 1) {
            await service.recordExecution({
                name: `Query ${index}`,
                entityName: "appointments",
                query: mockQueryDefinition,
                fetchXml: `<fetch id="${index}" />`
            });
        }

        const history = await service.listHistory();
        expect(history).toHaveLength(20);
        expect(history[0].name).toBe("Query 24");
    });

    it("returns built-in templates", () => {
        const templates = service.createTemplateQueries("system");
        expect(templates).toHaveLength(5);
        expect(templates.every((template) => template.isTemplate)).toBe(true);
    });

    it("validates loaded queries against available entities", async () => {
        const id = await service.saveQuery(buildSavedQuery({
            query: {
                ...mockQueryDefinition,
                columns: ["missingColumn"]
            }
        }));
        const query = await service.loadQuery(id);

        const validation = service.validateLoadedQuery(query, [
            {
                logicalName: "appointments",
                attributes: [{ logicalName: "brcicls_paymentstatus", isValidForRead: true }]
            }
        ]);

        expect(validation.isValid).toBe(true);
        expect(validation.issues[0].message).toContain("missingColumn");
    });
});

// Made with Bob
