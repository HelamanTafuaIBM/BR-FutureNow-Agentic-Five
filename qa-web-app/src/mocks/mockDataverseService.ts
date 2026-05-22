import {
    IAttributeMetadata,
    IEntityMetadata,
    IQueryDefinition,
    ISecurityContext
} from "../types";
import { buildFetchXml } from "../services/fetchXmlBuilder";
import { filterAttributesBySecurity, filterEntitiesByPrivilege } from "../services/securityFilter";
import {
    mockEntities,
    mockQueryDefinition,
    mockResultsByEntity,
    mockScenarioFlags,
    mockSecurityContext
} from "./mockData";

export interface IMockDataverseScenario {
    delayMs?: number;
    forceError?: boolean;
    pageSize?: number;
}

const wait = async (delayMs: number): Promise<void> =>
    new Promise((resolve) => globalThis.setTimeout(resolve, delayMs));

/**
 * Mock Dataverse service for local UI development without a live environment.
 */
export class MockDataverseService {
    private scenario: IMockDataverseScenario = {
        delayMs: mockScenarioFlags.dataverseDelayMs,
        forceError: mockScenarioFlags.forceDataverseError,
        pageSize: 1
    };

    public initialize(): void {
        return;
    }

    public async executeQuery(query: IQueryDefinition): Promise<Record<string, unknown>[]> {
        await wait(this.scenario.delayMs ?? 0);

        if (this.scenario.forceError) {
            throw new Error("Mock Dataverse query execution failed.");
        }

        const entityName = query.entityName.toLowerCase();
        const records = mockResultsByEntity[entityName] ?? [];
        return this.paginate(records).flat();
    }

    public async getEntityMetadata(entityName: string): Promise<IEntityMetadata> {
        await wait(this.scenario.delayMs ?? 0);

        const entity = mockEntities.find((item) => item.logicalName === entityName.toLowerCase());

        if (!entity) {
            throw new Error(`Mock Dataverse metadata not found for entity: ${entityName}`);
        }

        return entity;
    }

    public async getUserSecurityContext(): Promise<ISecurityContext> {
        await wait(this.scenario.delayMs ?? 0);
        return mockSecurityContext;
    }

    public async retrieveMultiple(entityName: string, _fetchXml: string): Promise<Record<string, unknown>[]> {
        await wait(this.scenario.delayMs ?? 0);

        if (this.scenario.forceError) {
            throw new Error("Mock Dataverse retrieveMultiple failed.");
        }

        return this.paginate(mockResultsByEntity[entityName.toLowerCase()] ?? []).flat();
    }

    public async retrieveRecord(
        entityName: string,
        id: string,
        columns?: string[]
    ): Promise<Record<string, unknown>> {
        await wait(this.scenario.delayMs ?? 0);

        const records = mockResultsByEntity[entityName.toLowerCase()] ?? [];
        const record = records.find((item) => Object.values(item).includes(id));

        if (!record) {
            throw new Error(`Mock Dataverse record not found: ${entityName}/${id}`);
        }

        if (!columns || columns.length === 0) {
            return record;
        }

        return columns.reduce<Record<string, unknown>>((selected, column) => {
            selected[column] = record[column];
            return selected;
        }, {});
    }

    public buildFetchXml(query: IQueryDefinition = mockQueryDefinition): string {
        return buildFetchXml(query);
    }

    public filterEntitiesByPrivilege(
        entities: IEntityMetadata[],
        context: ISecurityContext = mockSecurityContext
    ): IEntityMetadata[] {
        return filterEntitiesByPrivilege(entities, context);
    }

    public filterAttributesBySecurity(
        attributes: IAttributeMetadata[],
        context: ISecurityContext = mockSecurityContext
    ): IAttributeMetadata[] {
        return filterAttributesBySecurity(attributes, context);
    }

    public setScenario(nextScenario: IMockDataverseScenario): void {
        this.scenario = {
            ...this.scenario,
            ...nextScenario
        };
    }

    public reset(): void {
        this.scenario = {
            delayMs: mockScenarioFlags.dataverseDelayMs,
            forceError: false,
            pageSize: 1
        };
    }

    private paginate(records: Record<string, unknown>[]): Record<string, unknown>[][] {
        const pageSize = Math.max(1, this.scenario.pageSize ?? records.length ?? 1);
        const pages: Record<string, unknown>[][] = [];

        for (let index = 0; index < records.length; index += pageSize) {
            pages.push(records.slice(index, index + pageSize));
        }

        return pages;
    }
}

export const mockDataverseService = new MockDataverseService();

// Made with Bob