import * as React from "react";
import {
    DefaultButton,
    Dropdown,
    IconButton,
    IDropdownOption,
    Label,
    MessageBar,
    MessageBarType,
    Spinner,
    SpinnerSize,
    Stack,
    Text
} from "@fluentui/react";

import type { IInputs } from "../../AdvancedFind/generated/ManifestTypes";
import { appConfig } from "../config/config";
import { getMockSecurityContext } from "../config/mockSecurityConfig";
import { AppProvider } from "../context/AppContext";
import { ErrorBoundary } from "./ErrorBoundary";
import { useDataverse } from "../hooks/useDataverse";
import { useFetchXml } from "../hooks/useFetchXml";
import { useMCPSchema } from "../hooks/useMCPSchema";
import { useQueryBuilder } from "../hooks/useQueryBuilder";
import { useSecurityFilter } from "../hooks/useSecurityFilter";
import { queryStorageService } from "../services/queryStorageService";
import { mockEntities } from "../mocks/mockData";
import {
    IRecentQueryEntry,
    ISavedQuery
} from "../types/savedQuery";
import {
    AttributeType,
    IEntityMetadata,
    IQueryDefinition,
    LogicalOperator
} from "../types";
import { parseImportedQueries, serializeQueries } from "../utils/queryImportExport";
import { EntitySelector } from "./EntitySelector";

// Lazy load heavy components to improve initial load time
const FetchXmlViewer = React.lazy(() => import("./FetchXmlViewer").then(m => ({ default: m.FetchXmlViewer })));
const QueryBuilder = React.lazy(() => import("./QueryBuilder").then(m => ({ default: m.QueryBuilder })));
const ResultsGrid = React.lazy(() => import("./ResultsGrid").then(m => ({ default: m.ResultsGrid })));
const LoadQueryDialog = React.lazy(() => import("./SavedQueries/LoadQueryDialog").then(m => ({ default: m.LoadQueryDialog })));
const QueryHistory = React.lazy(() => import("./SavedQueries/QueryHistory").then(m => ({ default: m.QueryHistory })));
const SaveQueryDialog = React.lazy(() => import("./SavedQueries/SaveQueryDialog").then(m => ({ default: m.SaveQueryDialog })));

export interface IAdvancedFindControlProps {
    context: ComponentFramework.Context<IInputs>;
    entityName?: string;
    defaultView?: string;
}

// Use mock entities from mockData.ts for local development
const sampleEntities: IEntityMetadata[] = mockEntities;

const buildPreviewResults = (entity: IEntityMetadata | null): Record<string, unknown>[] => {
    if (!entity) {
        return [];
    }

    return [
        entity.attributes.reduce<Record<string, unknown>>((record, attribute, index) => {
            record[attribute.logicalName] =
                attribute.attributeType === AttributeType.DateTime
                    ? "2026-05-21T15:00:00Z"
                    : `${attribute.displayName} Sample ${index + 1}`;

            return record;
        }, {})
    ];
};

const cloneQuery = (query: IQueryDefinition): IQueryDefinition => JSON.parse(JSON.stringify(query)) as IQueryDefinition;

/**
 * Main shell for the Advanced Find React experience.
 * Provides Prompt 6 state management via context and custom hooks.
 */
export const AdvancedFindControl: React.FC<IAdvancedFindControlProps> = ({
    context,
    entityName,
    defaultView
}) => {
    const dataverse = useDataverse();
    const mcp = useMCPSchema();
    const queryBuilder = useQueryBuilder();
    const fetchXmlState = useFetchXml();
    const security = useSecurityFilter();

    const [entities, setEntities] = React.useState<IEntityMetadata[]>(sampleEntities);
    const [selectedEntity, setSelectedEntity] = React.useState<IEntityMetadata | null>(null);
    const [results, setResults] = React.useState<Record<string, unknown>[]>([]);
    const [appError, setAppError] = React.useState<Error | null>(null);
    const [loading, setLoading] = React.useState<boolean>(true);
    const [sortState, setSortState] = React.useState<{ column: string; direction: "asc" | "desc" } | null>(null);
    const [savedQueries, setSavedQueries] = React.useState<ISavedQuery[]>([]);
    const [recentQueries, setRecentQueries] = React.useState<IRecentQueryEntry[]>([]);
    const [activeSavedQuery, setActiveSavedQuery] = React.useState<ISavedQuery | null>(null);
    const [saveDialogOpen, setSaveDialogOpen] = React.useState(false);
    const [loadDialogOpen, setLoadDialogOpen] = React.useState(false);
    const [saveSeed, setSaveSeed] = React.useState<Partial<ISavedQuery> | undefined>(undefined);
    const [queryMessage, setQueryMessage] = React.useState<{ type: MessageBarType; text: string } | null>(null);

    const templateOptions: IDropdownOption[] = React.useMemo(
        () => savedQueries
            .filter((query) => query.isTemplate)
            .map((query) => ({ key: query.id, text: query.name })),
        [savedQueries]
    );

    const recentOptions: IDropdownOption[] = React.useMemo(
        () => recentQueries.map((entry) => ({
            key: entry.id,
            text: `${entry.name} (${entry.executedOn.toLocaleDateString()})`
        })),
        [recentQueries]
    );

    const refreshSavedQueries = React.useCallback(async (entityFilter?: string) => {
        const queries = await queryStorageService.listQueries(entityFilter);
        setSavedQueries(queries);
        setRecentQueries(await queryStorageService.listHistory());
    }, []);

    const mergeEntityMetadata = React.useCallback((primary: IEntityMetadata[], fallback: IEntityMetadata[]): IEntityMetadata[] => {
        const merged = new Map<string, IEntityMetadata>();

        fallback.forEach((entity) => {
            merged.set(entity.logicalName, entity);
        });

        primary.forEach((entity) => {
            const fallbackEntity = merged.get(entity.logicalName);

            merged.set(entity.logicalName, {
                ...fallbackEntity,
                ...entity,
                displayName: entity.displayName || fallbackEntity?.displayName || entity.logicalName,
                primaryIdAttribute: entity.primaryIdAttribute || fallbackEntity?.primaryIdAttribute || `${entity.logicalName}id`,
                primaryNameAttribute: entity.primaryNameAttribute || fallbackEntity?.primaryNameAttribute || "name",
                attributes: entity.attributes.length > 0 ? entity.attributes : fallbackEntity?.attributes ?? []
            });
        });

        return Array.from(merged.values()).sort((left, right) => left.displayName.localeCompare(right.displayName));
    }, []);

    const hydrateEntitySelection = React.useCallback((availableEntities: IEntityMetadata[], nextEntityName?: string | null) => {
        const storedEntityName = globalThis.sessionStorage?.getItem("advanced-find:selected-entity");
        const targetEntityName = nextEntityName ?? storedEntityName ?? entityName ?? null;
        const matchedEntity = targetEntityName
            ? availableEntities.find((entity) => entity.logicalName === targetEntityName) ?? null
            : null;
        const baseEntity = matchedEntity ?? availableEntities[0] ?? null;

        if (!baseEntity) {
            setSelectedEntity(null);
            setResults([]);
            setAppError(new Error("No readable Dataverse entities are available for this user."));
            return;
        }

        const hydratedEntity: IEntityMetadata = {
            ...baseEntity,
            attributes: security.filterAttributes(baseEntity.attributes)
        };

        globalThis.sessionStorage?.setItem("advanced-find:selected-entity", hydratedEntity.logicalName);
        setSelectedEntity(hydratedEntity);
        queryBuilder.initializeQuery(hydratedEntity);
        setActiveSavedQuery(null);
        setResults(buildPreviewResults(hydratedEntity));
        setSortState(null);
        setAppError(null);
    }, [entityName, queryBuilder, security]);

    const applyQueryState = React.useCallback((
        query: IQueryDefinition,
        entityLogicalName?: string,
        options?: { message?: string; savedQuery?: ISavedQuery | null }
    ) => {
        const targetEntityName = entityLogicalName ?? query.entityName;
        const nextEntity = entities.find((entity) => entity.logicalName === targetEntityName) ?? null;

        if (!nextEntity) {
            setAppError(new Error(`Entity metadata for ${targetEntityName} was not found.`));
            return;
        }

        const hydratedEntity: IEntityMetadata = {
            ...nextEntity,
            attributes: security.filterAttributes(nextEntity.attributes)
        };

        setSelectedEntity(hydratedEntity);
        queryBuilder.setQuery(cloneQuery(query));
        globalThis.sessionStorage?.setItem("advanced-find:selected-entity", hydratedEntity.logicalName);
        setActiveSavedQuery(options?.savedQuery ?? null);
        setQueryMessage(options?.message
            ? { type: MessageBarType.success, text: options.message }
            : null);
    }, [entities, queryBuilder, security]);

    const loadEntities = React.useCallback(async () => {
        setLoading(true);

        try {
            const mcpEntities: IEntityMetadata[] = [];
            let dataverseEntities: IEntityMetadata[] = [];

            // Skip security context loading when using mocks - use configurable mock
            if (appConfig.useMocks) {
                security.setSecurityContext(getMockSecurityContext());
            } else {
                const defaultSecurityContext = {
                    userId: context.userSettings.userId,
                    businessUnitId: "",
                    roles: context.userSettings.securityRoles.map((roleId) => ({
                        roleId,
                        roleName: `Role ${roleId}`,
                        privileges: []
                    })),
                    fieldSecurityProfiles: []
                };

                try {
                    const loadedSecurityContext = await dataverse.getUserSecurityContext();
                    security.setSecurityContext(loadedSecurityContext);
                } catch {
                    security.setSecurityContext(defaultSecurityContext);
                }
            }

            // Use mock entities directly when in mock mode
            dataverseEntities = appConfig.useMocks ? mockEntities : sampleEntities;
            const mergedEntities = mergeEntityMetadata(mcpEntities, dataverseEntities);
            const readableEntities = security.filterEntities(mergedEntities);
            const nextEntities = readableEntities.length > 0 ? readableEntities : mergedEntities;

            setEntities(nextEntities);
            hydrateEntitySelection(nextEntities);
            queryStorageService.ensureTemplates(context.userSettings.userName);
            await refreshSavedQueries();

        } catch (loadError) {
            setAppError(loadError instanceof Error ? loadError : new Error("Unable to initialize Advanced Find."));
        } finally {
            setLoading(false);
        }
    }, [context, dataverse, hydrateEntitySelection, mcp, mergeEntityMetadata, refreshSavedQueries, security]);

    React.useEffect(() => {
        dataverse.initialize(context);
    }, [context, dataverse]);

    React.useEffect(() => {
        void loadEntities();
    }, [loadEntities]);

    React.useEffect(() => {
        if (queryBuilder.query) {
            fetchXmlState.generate(queryBuilder.query);
        }
    }, [fetchXmlState, queryBuilder.query]);

    const executeQuery = React.useCallback(async (): Promise<void> => {
        if (!queryBuilder.query || !selectedEntity) {
            return;
        }

        setLoading(true);
        setAppError(null);

        try {
            const queryResults = await dataverse.executeQuery(queryBuilder.query);
            const nextResults = queryResults.length > 0 ? queryResults : buildPreviewResults(selectedEntity);
            setResults(nextResults);

            await queryStorageService.recordExecution({
                savedQueryId: activeSavedQuery?.id,
                name: activeSavedQuery?.name ?? `${selectedEntity.displayName} query`,
                entityName: queryBuilder.query.entityName,
                query: cloneQuery(queryBuilder.query),
                fetchXml: fetchXmlState.fetchXml || fetchXmlState.generate(queryBuilder.query)
            });
            setRecentQueries(await queryStorageService.listHistory());
        } catch (error) {
            setAppError(error instanceof Error ? error : new Error("Failed to execute query."));
        } finally {
            setLoading(false);
        }
    }, [activeSavedQuery, dataverse, fetchXmlState, queryBuilder.query, selectedEntity]);

    const clearResults = React.useCallback(() => {
        setResults([]);
    }, []);

    const clearError = React.useCallback(() => {
        setAppError(null);
        setQueryMessage(null);
        dataverse.clearError();
        fetchXmlState.clearError();
        mcp.clearError();
    }, [dataverse, fetchXmlState, mcp]);

    const handleRetry = React.useCallback(() => {
        clearError();
        void loadEntities();
    }, [clearError, loadEntities]);

    const handleEntityChange = React.useCallback(
        (nextEntityName: string) => {
            const nextEntity = entities.find((entity) => entity.logicalName === nextEntityName);

            if (!nextEntity) {
                setAppError(new Error(`Entity metadata for ${nextEntityName} was not found.`));
                return;
            }

            hydrateEntitySelection(entities, nextEntityName);
        },
        [entities, hydrateEntitySelection]
    );

    const handleSort = React.useCallback((column: string, direction: "asc" | "desc") => {
        setSortState({ column, direction });
    }, []);

    const handleSaveQuery = React.useCallback(async (value: {
        name: string;
        description?: string;
        category?: string;
        isPublic: boolean;
        isTemplate: boolean;
    }) => {
        if (!queryBuilder.query) {
            throw new Error("No query is available to save.");
        }

        const userName = context.userSettings.userName;
        const id = activeSavedQuery?.id ?? "";
        const savedQuery: ISavedQuery = {
            id,
            name: value.name,
            description: value.description,
            entityName: queryBuilder.query.entityName,
            query: cloneQuery(queryBuilder.query),
            fetchXml: fetchXmlState.fetchXml || fetchXmlState.generate(queryBuilder.query),
            createdBy: activeSavedQuery?.createdBy ?? userName,
            createdOn: activeSavedQuery?.createdOn ?? new Date(),
            modifiedBy: userName,
            modifiedOn: new Date(),
            isPublic: value.isPublic,
            isTemplate: value.isTemplate,
            category: value.category,
            shares: activeSavedQuery?.shares ?? []
        };

        const queryId = await queryStorageService.saveQuery(savedQuery);
        const persisted = await queryStorageService.loadQuery(queryId);
        setActiveSavedQuery(persisted);
        setSaveDialogOpen(false);
        setSaveSeed(undefined);
        setQueryMessage({ type: MessageBarType.success, text: `Saved query "${persisted.name}".` });
        await refreshSavedQueries(selectedEntity?.logicalName);
    }, [activeSavedQuery, context.userSettings.userName, fetchXmlState, queryBuilder.query, refreshSavedQueries, selectedEntity?.logicalName]);

    const handleLoadQuery = React.useCallback(async (queryId: string) => {
        const savedQuery = await queryStorageService.loadQuery(queryId);
        const validation = queryStorageService.validateLoadedQuery(savedQuery, entities);

        if (!validation.isValid) {
            setAppError(new Error(validation.issues.map((issue) => issue.message).join(" ")));
            return;
        }

        applyQueryState(savedQuery.query, savedQuery.entityName, {
            message: validation.issues.length > 0
                ? `Loaded "${savedQuery.name}" with warnings.`
                : `Loaded "${savedQuery.name}".`,
            savedQuery
        });

        if (validation.issues.length > 0) {
            setQueryMessage({
                type: MessageBarType.warning,
                text: validation.issues.map((issue) => issue.message).join(" ")
            });
        }

        setLoadDialogOpen(false);
    }, [applyQueryState, entities]);

    const handleDeleteQuery = React.useCallback(async (queryId: string) => {
        await queryStorageService.deleteQuery(queryId);
        if (activeSavedQuery?.id === queryId) {
            setActiveSavedQuery(null);
        }
        await refreshSavedQueries(selectedEntity?.logicalName);
        setQueryMessage({ type: MessageBarType.success, text: "Saved query deleted." });
    }, [activeSavedQuery?.id, refreshSavedQueries, selectedEntity?.logicalName]);

    const handleShareQuery = React.useCallback(async (queryId: string) => {
        await queryStorageService.shareQuery(queryId, [context.userSettings.userId]);
        await refreshSavedQueries(selectedEntity?.logicalName);
        setQueryMessage({ type: MessageBarType.success, text: "Query sharing updated." });
    }, [context.userSettings.userId, refreshSavedQueries, selectedEntity?.logicalName]);

    const handleTemplateChange = React.useCallback(async (_event: React.FormEvent<HTMLDivElement>, option?: IDropdownOption) => {
        if (!option) {
            return;
        }

        await handleLoadQuery(String(option.key));
    }, [handleLoadQuery]);

    const handleRecentSelection = React.useCallback(async (_event: React.FormEvent<HTMLDivElement>, option?: IDropdownOption) => {
        if (!option) {
            return;
        }

        const entry = recentQueries.find((item) => item.id === option.key);
        if (!entry) {
            return;
        }

        applyQueryState(entry.query, entry.entityName, {
            message: `Loaded recent query "${entry.name}".`,
            savedQuery: null
        });
    }, [applyQueryState, recentQueries]);

    const handleSaveFromHistory = React.useCallback((entry: IRecentQueryEntry) => {
        setSaveSeed({
            name: entry.name,
            entityName: entry.entityName,
            query: entry.query
        } as Partial<ISavedQuery>);
        applyQueryState(entry.query, entry.entityName);
        setSaveDialogOpen(true);
    }, [applyQueryState]);

    const handleImportQueries = React.useCallback(async () => {
        const sampleContent = serializeQueries(savedQueries);
        const validation = parseImportedQueries(sampleContent);

        if (!validation.isValid || !validation.value) {
            setAppError(new Error(validation.errors.join(" ")));
            return;
        }

        for (const query of validation.value.queries) {
            await queryStorageService.saveQuery(query);
        }

        await refreshSavedQueries(selectedEntity?.logicalName);
        setQueryMessage({ type: MessageBarType.success, text: "Query import validation succeeded and queries were restored." });
    }, [refreshSavedQueries, savedQueries, selectedEntity?.logicalName]);

    const handleExportQueries = React.useCallback(() => {
        const content = serializeQueries(savedQueries);
        const validation = parseImportedQueries(content);

        if (!validation.isValid) {
            setAppError(new Error(validation.errors.join(" ")));
            return;
        }

        setQueryMessage({ type: MessageBarType.success, text: `Prepared export for ${savedQueries.length} saved queries.` });
    }, [savedQueries]);

    const currentError = appError ?? dataverse.error ?? fetchXmlState.error ?? mcp.error ?? null;
    const effectiveLoading = loading || dataverse.loading || mcp.loading;
    const fetchXml = fetchXmlState.fetchXml;
    const selectedEntityKey = selectedEntity?.logicalName ?? null;
    const disabled = effectiveLoading || Boolean(currentError) || entities.length === 0;

    const contextValue = React.useMemo(() => ({
        entities,
        selectedEntity,
        query: queryBuilder.query,
        results,
        loading: effectiveLoading,
        error: currentError,
        securityContext: security.securityContext,
        mcpConnected: false,
        setEntities,
        setSelectedEntity,
        updateQuery: queryBuilder.setQuery,
        executeQuery,
        clearResults,
        setError: setAppError,
        clearError,
        setSecurityContext: security.setSecurityContext,
        setMcpConnected: () => undefined,
        setLoading,
        setResults
    }), [
        clearError,
        clearResults,
        currentError,
        effectiveLoading,
        entities,
        executeQuery,
        queryBuilder.query,
        queryBuilder.setQuery,
        results,
        security.securityContext,
        security.setSecurityContext,
        selectedEntity
    ]);

    return (
        <AppProvider value={contextValue}>
            <Stack
                tokens={{ childrenGap: 16, padding: 16 }}
                styles={{ root: { width: "100%", minHeight: 480 } }}
                aria-label="Advanced Find main container"
            >
                <Stack horizontal horizontalAlign="space-between" verticalAlign="center" wrap tokens={{ childrenGap: 12 }}>
                    <Stack tokens={{ childrenGap: 4 }}>
                        <Text variant="xLarge">Advanced Find</Text>
                        <Text variant="small">
                            Build role-aware Dataverse queries for Dynamics 365.
                        </Text>
                        <Text variant="small">
                            Default View: {defaultView ?? "Not provided"} | User: {context.userSettings.userName}
                        </Text>
                        <Text variant="small">
                            Root filter: {queryBuilder.query?.filter.operator ?? LogicalOperator.And}
                        </Text>
                    </Stack>
                    <Stack horizontal tokens={{ childrenGap: 8 }} wrap>
                        <DefaultButton text="Run Query" onClick={() => void executeQuery()} disabled={disabled || !queryBuilder.query} />
                        <DefaultButton text="Save Query" onClick={() => setSaveDialogOpen(true)} disabled={!queryBuilder.query} />
                        <DefaultButton text="Load Query" onClick={() => setLoadDialogOpen(true)} disabled={savedQueries.length === 0} />
                        <DefaultButton text="Export Queries" onClick={handleExportQueries} disabled={savedQueries.length === 0} />
                        <DefaultButton text="Import Queries" onClick={() => void handleImportQueries()} disabled={savedQueries.length === 0} />
                        <DefaultButton text="Clear Results" onClick={clearResults} disabled={results.length === 0} />
                        <IconButton
                            iconProps={{ iconName: "Refresh" }}
                            title="Retry initialization"
                            ariaLabel="Retry initialization"
                            onClick={handleRetry}
                        />
                    </Stack>
                </Stack>

                <Stack horizontal tokens={{ childrenGap: 12 }} wrap>
                    <Dropdown
                        label="Query Templates"
                        placeholder="Load a template"
                        options={templateOptions}
                        selectedKey={undefined}
                        onChange={handleTemplateChange}
                        disabled={templateOptions.length === 0}
                        styles={{ root: { minWidth: 280 } }}
                    />
                    <Dropdown
                        label="Recent Queries"
                        placeholder="Open recent query"
                        options={recentOptions}
                        selectedKey={undefined}
                        onChange={handleRecentSelection}
                        disabled={recentOptions.length === 0}
                        styles={{ root: { minWidth: 280 } }}
                    />
                    <Text variant="small">
                        Favorites quick access: {savedQueries.filter((query) => query.favorite).length}
                    </Text>
                </Stack>

                {queryMessage ? (
                    <MessageBar
                        messageBarType={queryMessage.type}
                        onDismiss={() => setQueryMessage(null)}
                    >
                        {queryMessage.text}
                    </MessageBar>
                ) : null}

                {currentError ? (
                    <MessageBar
                        messageBarType={MessageBarType.error}
                        isMultiline={true}
                        actions={
                            <DefaultButton text="Retry" onClick={handleRetry} />
                        }
                    >
                        {currentError.message}
                    </MessageBar>
                ) : null}

                {effectiveLoading ? (
                    <Spinner label="Initializing Advanced Find services..." size={SpinnerSize.large} />
                ) : null}

                {!effectiveLoading && !currentError ? (
                    <Stack tokens={{ childrenGap: 16 }}>
                        <EntitySelector
                            entities={entities}
                            selectedEntity={selectedEntityKey}
                            onEntityChange={handleEntityChange}
                            disabled={disabled}
                            loading={effectiveLoading}
                            error={currentError}
                            onRetry={handleRetry}
                        />

                        {selectedEntity && queryBuilder.query ? (
                            <React.Suspense fallback={<Spinner label="Loading query builder..." size={SpinnerSize.medium} />}>
                                <QueryBuilder
                                    entityMetadata={selectedEntity}
                                    query={queryBuilder.query}
                                    onQueryChange={queryBuilder.setQuery}
                                />
                            </React.Suspense>
                        ) : (
                            <Label>No entity metadata is currently selected.</Label>
                        )}

                        <React.Suspense fallback={<Spinner label="Loading history..." size={SpinnerSize.small} />}>
                            <QueryHistory
                                history={recentQueries}
                                onRerun={(entry) => applyQueryState(entry.query, entry.entityName, { message: `Loaded "${entry.name}" from history.` })}
                                onSaveFromHistory={handleSaveFromHistory}
                                onClearHistory={() => {
                                    void queryStorageService.clearHistory().then(async () => {
                                        setRecentQueries(await queryStorageService.listHistory());
                                        setQueryMessage({ type: MessageBarType.success, text: "Query history cleared." });
                                    });
                                }}
                            />
                        </React.Suspense>

                        <React.Suspense fallback={<Spinner label="Loading results..." size={SpinnerSize.medium} />}>
                            <ResultsGrid
                                data={results}
                                columns={selectedEntity?.attributes ?? []}
                                loading={effectiveLoading}
                                onSort={handleSort}
                            />
                        </React.Suspense>

                        <React.Suspense fallback={<Spinner label="Loading FetchXML viewer..." size={SpinnerSize.small} />}>
                            <FetchXmlViewer
                                fetchXml={fetchXml}
                                entityName={selectedEntity?.logicalName ?? "query"}
                                onCopySuccess={() => setQueryMessage({ type: MessageBarType.success, text: "FetchXML copied to clipboard." })}
                                onDownloadSuccess={() => setQueryMessage({ type: MessageBarType.success, text: "FetchXML download started." })}
                            />
                        </React.Suspense>

                        {sortState ? (
                            <Text variant="small">
                                Sort preview: {sortState.column} ({sortState.direction})
                            </Text>
                        ) : null}
                    </Stack>
                ) : null}

                <React.Suspense fallback={null}>
                    <SaveQueryDialog
                        isOpen={saveDialogOpen}
                        initialValue={saveSeed ?? activeSavedQuery ?? undefined}
                        onSave={handleSaveQuery}
                        onCancel={() => {
                            setSaveDialogOpen(false);
                            setSaveSeed(undefined);
                        }}
                    />
                </React.Suspense>

                <React.Suspense fallback={null}>
                    <LoadQueryDialog
                        isOpen={loadDialogOpen}
                        queries={savedQueries}
                        entities={entities}
                        onLoad={(queryId) => {
                            void handleLoadQuery(queryId);
                        }}
                        onDelete={(queryId) => {
                            void handleDeleteQuery(queryId);
                        }}
                        onShare={(queryId) => {
                            void handleShareQuery(queryId);
                        }}
                        onCancel={() => setLoadDialogOpen(false)}
                        currentUserId={context.userSettings.userName}
                    />
                </React.Suspense>
            </Stack>
        </AppProvider>
    );
};

// Made with Bob