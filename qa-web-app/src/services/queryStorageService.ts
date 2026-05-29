import { buildFetchXml } from "./fetchXmlBuilder";
import { IQueryDefinition } from "../types";
import {
    IQueryLoadValidationResult,
    IQueryShareTarget,
    IRecentQueryEntry,
    ISavedQuery,
    QueryCategory,
    QueryPermissionLevel
} from "../types/savedQuery";

const STORAGE_KEY = "advanced-find:saved-queries";
const HISTORY_KEY = "advanced-find:query-history";
const VERSION = "1.0.0";
const HISTORY_LIMIT = 20;

const createId = (prefix: string): string => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

function isStorageAvailable(): boolean {
    try {
        return typeof globalThis.localStorage !== "undefined";
    } catch {
        return false;
    }
}

function serializeQuery(savedQuery: ISavedQuery): Record<string, unknown> {
    return {
        ...savedQuery,
        createdOn: savedQuery.createdOn.toISOString(),
        modifiedOn: savedQuery.modifiedOn.toISOString()
    };
}

function deserializeQuery(savedQuery: Record<string, unknown>): ISavedQuery {
    return {
        ...(savedQuery as unknown as ISavedQuery),
        createdOn: new Date(String(savedQuery.createdOn)),
        modifiedOn: new Date(String(savedQuery.modifiedOn))
    };
}

function deserializeHistoryEntry(entry: Record<string, unknown>): IRecentQueryEntry {
    return {
        ...(entry as unknown as IRecentQueryEntry),
        executedOn: new Date(String(entry.executedOn))
    };
}

function cloneQueryDefinition(query: IQueryDefinition): IQueryDefinition {
    return JSON.parse(JSON.stringify(query)) as IQueryDefinition;
}

export class QueryStorageService {
    private inMemoryQueries: ISavedQuery[] = [];
    private inMemoryHistory: IRecentQueryEntry[] = [];

    public async saveQuery(query: ISavedQuery): Promise<string> {
        const queries = this.readQueries();
        const now = new Date();
        const existingIndex = queries.findIndex((item) => item.id === query.id && query.id.length > 0);
        const identifier = existingIndex >= 0 ? query.id : query.id || createId("saved-query");
        const baseCreatedOn = existingIndex >= 0 ? queries[existingIndex].createdOn : now;
        const baseCreatedBy = existingIndex >= 0 ? queries[existingIndex].createdBy : query.createdBy;
        const normalized: ISavedQuery = {
            ...query,
            id: identifier,
            fetchXml: query.fetchXml || buildFetchXml(query.query),
            createdOn: baseCreatedOn,
            modifiedOn: now,
            createdBy: baseCreatedBy,
            modifiedBy: query.modifiedBy || query.createdBy,
            category: query.category || QueryCategory.Custom,
            query: cloneQueryDefinition(query.query),
            shares: [...(query.shares ?? [])],
            exampleResults: [...(query.exampleResults ?? [])],
            parameters: [...(query.parameters ?? [])]
        };

        if (existingIndex >= 0) {
            queries[existingIndex] = normalized;
        } else {
            queries.push(normalized);
        }

        this.writeQueries(queries);
        return identifier;
    }

    public async loadQuery(id: string): Promise<ISavedQuery> {
        const query = this.readQueries().find((item) => item.id === id);

        if (!query) {
            throw new Error(`Saved query "${id}" was not found.`);
        }

        return {
            ...query,
            query: cloneQueryDefinition(query.query),
            shares: [...(query.shares ?? [])],
            exampleResults: [...(query.exampleResults ?? [])],
            parameters: [...(query.parameters ?? [])]
        };
    }

    public async listQueries(entityName?: string): Promise<ISavedQuery[]> {
        const queries = this.readQueries()
            .filter((query) => !entityName || query.entityName === entityName)
            .sort((left, right) => right.modifiedOn.getTime() - left.modifiedOn.getTime());

        return queries.map((query) => ({
            ...query,
            query: cloneQueryDefinition(query.query)
        }));
    }

    public async deleteQuery(id: string): Promise<void> {
        const queries = this.readQueries().filter((query) => query.id !== id);
        this.writeQueries(queries);
    }

    public async updateQuery(id: string, updates: Partial<ISavedQuery>): Promise<void> {
        const existing = await this.loadQuery(id);
        await this.saveQuery({
            ...existing,
            ...updates,
            id,
            modifiedOn: new Date(),
            query: updates.query ? cloneQueryDefinition(updates.query) : existing.query
        });
    }

    public async shareQuery(id: string, userIds: string[]): Promise<void> {
        const existing = await this.loadQuery(id);
        const currentShares = existing.shares ?? [];
        const nextShares: IQueryShareTarget[] = [...currentShares];

        userIds.forEach((userId) => {
            if (!nextShares.some((share) => share.type === "user" && share.id === userId)) {
                nextShares.push({
                    type: "user",
                    id: userId,
                    permissionLevel: QueryPermissionLevel.View
                });
            }
        });

        await this.updateQuery(id, {
            isPublic: true,
            shares: nextShares
        });
    }

    public async recordExecution(entry: Omit<IRecentQueryEntry, "id" | "executedOn"> & Partial<Pick<IRecentQueryEntry, "id" | "executedOn">>): Promise<void> {
        const history = this.readHistory();
        const nextEntry: IRecentQueryEntry = {
            id: entry.id || createId("recent-query"),
            executedOn: entry.executedOn ?? new Date(),
            savedQueryId: entry.savedQueryId,
            name: entry.name,
            entityName: entry.entityName,
            query: cloneQueryDefinition(entry.query),
            fetchXml: entry.fetchXml
        };

        const deduplicated = history.filter((item) =>
            !(item.savedQueryId && nextEntry.savedQueryId && item.savedQueryId === nextEntry.savedQueryId)
        );

        const nextHistory = [nextEntry, ...deduplicated].slice(0, HISTORY_LIMIT);
        this.writeHistory(nextHistory);
    }

    public async listHistory(): Promise<IRecentQueryEntry[]> {
        return this.readHistory();
    }

    public async clearHistory(): Promise<void> {
        this.writeHistory([]);
    }

    public validateLoadedQuery(query: ISavedQuery, availableEntities: { logicalName: string; attributes: { logicalName: string; isValidForRead?: boolean }[] }[]): IQueryLoadValidationResult {
        const issues: IQueryLoadValidationResult["issues"] = [];
        const entity = availableEntities.find((item) => item.logicalName === query.entityName);

        if (!entity) {
            issues.push({
                level: "error",
                message: `Entity "${query.entityName}" no longer exists or is not accessible.`
            });
        } else {
            query.query.columns.forEach((column: string) => {
                if (!entity.attributes.some((attribute) => attribute.logicalName === column)) {
                    issues.push({
                        level: "warning",
                        message: `Column "${column}" is no longer available on "${query.entityName}".`
                    });
                }
            });

            const validateGroup = (group: IQueryDefinition["filter"]): void => {
                group.conditions.forEach((condition) => {
                    const attribute = entity.attributes.find((item) => item.logicalName === condition.attributeName);
                    if (!attribute) {
                        issues.push({
                            level: "warning",
                            message: `Condition attribute "${condition.attributeName}" is no longer available.`
                        });
                    } else if (attribute.isValidForRead === false) {
                        issues.push({
                            level: "warning",
                            message: `You may not have access to attribute "${condition.attributeName}".`
                        });
                    }
                });

                (group.groups ?? []).forEach(validateGroup);
            };

            validateGroup(query.query.filter);
        }

        return {
            isValid: !issues.some((issue) => issue.level === "error"),
            issues
        };
    }

    public createTemplateQueries(createdBy = "system"): ISavedQuery[] {
        const now = new Date();

        return [
            {
                id: "template-active-clients",
                name: "Active Clients",
                description: "Clients with active lifecycle status.",
                entityName: "clients",
                query: {
                    entityName: "clients",
                    columns: ["brcicls_fullname", "EmailAddress", "brcicls_city"],
                    filter: {
                        id: "template-group-active-clients",
                        operator: "and" as IQueryDefinition["filter"]["operator"],
                        conditions: [
                            {
                                id: "template-condition-active-clients",
                                entityName: "clients",
                                attributeName: "brcicls_fullname",
                                operator: "Contains" as never,
                                value: "Active"
                            }
                        ],
                        groups: []
                    }
                },
                fetchXml: "",
                createdBy,
                createdOn: now,
                modifiedBy: createdBy,
                modifiedOn: now,
                isPublic: true,
                isTemplate: true,
                category: QueryCategory.Sales,
                usageInstructions: "Replace the name fragment with a segment or status-driven value.",
                exampleResults: [{ brcicls_fullname: "Maya Hernandez", EmailAddress: "maya.hernandez@example.com" }],
                parameters: [
                    {
                        id: "client-name-fragment",
                        label: "Client name contains",
                        attributeName: "brcicls_fullname",
                        defaultValue: ""
                    }
                ]
            },
            {
                id: "template-appointments-this-week",
                name: "Appointments This Week",
                description: "Service appointments scheduled during the current week.",
                entityName: "appointments",
                query: {
                    entityName: "appointments",
                    columns: ["brcicls_serviceid", "brcicls_dateofservice", "brcicls_paymentstatus"],
                    filter: {
                        id: "template-group-appointments-this-week",
                        operator: "and" as IQueryDefinition["filter"]["operator"],
                        conditions: [
                            {
                                id: "template-condition-appointments-this-week",
                                entityName: "appointments",
                                attributeName: "brcicls_dateofservice",
                                operator: "ThisWeek" as never,
                                value: "this-week"
                            }
                        ],
                        groups: []
                    }
                },
                fetchXml: "",
                createdBy,
                createdOn: now,
                modifiedBy: createdBy,
                modifiedOn: now,
                isPublic: true,
                isTemplate: true,
                category: QueryCategory.Service,
                usageInstructions: "Run as-is or change the operator to LastWeek/NextWeek for planning.",
                exampleResults: [{ brcicls_serviceid: "SRV-1002", brcicls_paymentstatus: "Paid" }]
            },
            {
                id: "template-overdue-work-orders",
                name: "Overdue Work Orders",
                description: "Work orders with unpaid or overdue balances.",
                entityName: "workorders",
                query: {
                    entityName: "workorders",
                    columns: ["brcicls_serviceappointment", "brcicls_amountdue"],
                    filter: {
                        id: "template-group-overdue-work-orders",
                        operator: "and" as IQueryDefinition["filter"]["operator"],
                        conditions: [
                            {
                                id: "template-condition-overdue-work-orders",
                                entityName: "workorders",
                                attributeName: "brcicls_amountdue",
                                operator: "GreaterThan" as never,
                                value: 0
                            }
                        ],
                        groups: []
                    }
                },
                fetchXml: "",
                createdBy,
                createdOn: now,
                modifiedBy: createdBy,
                modifiedOn: now,
                isPublic: true,
                isTemplate: true,
                category: QueryCategory.Operations,
                usageInstructions: "Use as a starting point for overdue follow-up views.",
                exampleResults: [{ brcicls_serviceappointment: "appt-001", brcicls_amountdue: 145.75 }]
            },
            {
                id: "template-top-10-clients-revenue",
                name: "Top 10 Clients by Revenue",
                description: "Starter template for top-spending clients.",
                entityName: "clients",
                query: {
                    entityName: "clients",
                    columns: ["brcicls_fullname", "EmailAddress"],
                    filter: {
                        id: "template-group-top-10-clients-revenue",
                        operator: "and" as IQueryDefinition["filter"]["operator"],
                        conditions: [
                            {
                                id: "template-condition-top-10-clients-revenue",
                                entityName: "clients",
                                attributeName: "brcicls_fullname",
                                operator: "NotNull" as never,
                                value: null
                            }
                        ],
                        groups: []
                    },
                    top: 10
                },
                fetchXml: "",
                createdBy,
                createdOn: now,
                modifiedBy: createdBy,
                modifiedOn: now,
                isPublic: true,
                isTemplate: true,
                category: QueryCategory.Reports,
                usageInstructions: "Augment with aggregate configuration in future slices; top=10 is pre-applied.",
                exampleResults: [{ brcicls_fullname: "Ethan Brooks" }]
            },
            {
                id: "template-recent-payments",
                name: "Recent Payments",
                description: "Payments received in the last 30 days.",
                entityName: "payments",
                query: {
                    entityName: "payments",
                    columns: ["brcicls_name", "brcicls_amountpaid"],
                    filter: {
                        id: "template-group-recent-payments",
                        operator: "and" as IQueryDefinition["filter"]["operator"],
                        conditions: [
                            {
                                id: "template-condition-recent-payments",
                                entityName: "payments",
                                attributeName: "brcicls_name",
                                operator: "NotNull" as never,
                                value: null
                            }
                        ],
                        groups: []
                    }
                },
                fetchXml: "",
                createdBy,
                createdOn: now,
                modifiedBy: createdBy,
                modifiedOn: now,
                isPublic: true,
                isTemplate: true,
                category: QueryCategory.Finance,
                usageInstructions: "Refine with a payment date attribute when present in your environment.",
                exampleResults: [{ brcicls_name: "Payment SRV-1001", brcicls_amountpaid: 145.75 }]
            }
        ].map((query) => ({
            ...query,
            fetchXml: buildFetchXml(query.query)
        }));
    }

    public ensureTemplates(createdBy = "system"): void {
        const queries = this.readQueries();
        const templates = this.createTemplateQueries(createdBy);
        const templateIds = new Set(templates.map((query) => query.id));
        const nonTemplateQueries = queries.filter((query) => !templateIds.has(query.id));
        this.writeQueries([...templates, ...nonTemplateQueries]);
    }

    private readQueries(): ISavedQuery[] {
        if (!isStorageAvailable()) {
            return [...this.inMemoryQueries];
        }

        const raw = globalThis.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return [...this.inMemoryQueries];
        }

        try {
            return (JSON.parse(raw) as Record<string, unknown>[]).map(deserializeQuery);
        } catch {
            return [];
        }
    }

    private writeQueries(queries: ISavedQuery[]): void {
        this.inMemoryQueries = [...queries];

        if (!isStorageAvailable()) {
            return;
        }

        globalThis.localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(queries.map(serializeQuery))
        );
    }

    private readHistory(): IRecentQueryEntry[] {
        if (!isStorageAvailable()) {
            return [...this.inMemoryHistory];
        }

        const raw = globalThis.localStorage.getItem(HISTORY_KEY);
        if (!raw) {
            return [...this.inMemoryHistory];
        }

        try {
            return (JSON.parse(raw) as Record<string, unknown>[]).map(deserializeHistoryEntry);
        } catch {
            return [];
        }
    }

    private writeHistory(history: IRecentQueryEntry[]): void {
        this.inMemoryHistory = [...history];

        if (!isStorageAvailable()) {
            return;
        }

        globalThis.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    }

    public getVersion(): string {
        return VERSION;
    }
}

export const queryStorageService = new QueryStorageService();

// Made with Bob
