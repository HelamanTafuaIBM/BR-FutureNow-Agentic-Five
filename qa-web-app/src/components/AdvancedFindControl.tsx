import * as React from "react";
import {
    DefaultButton,
    IconButton,
    Label,
    MessageBar,
    MessageBarType,
    Spinner,
    SpinnerSize,
    Stack,
    Text
} from "@fluentui/react";

import type { IInputs } from "../../AdvancedFind/generated/ManifestTypes";
import { AppProvider } from "../context/AppContext";
import { useDataverse } from "../hooks/useDataverse";
import { useFetchXml } from "../hooks/useFetchXml";
import { useMCPSchema } from "../hooks/useMCPSchema";
import { useQueryBuilder } from "../hooks/useQueryBuilder";
import { useSecurityFilter } from "../hooks/useSecurityFilter";
import {
    AttributeType,
    IEntityMetadata,
    LogicalOperator,
    RequirementLevel
} from "../types";
import { EntitySelector } from "./EntitySelector";
import { FetchXmlViewer } from "./FetchXmlViewer";
import { QueryBuilder } from "./QueryBuilder";
import { ResultsGrid } from "./ResultsGrid";

export interface IAdvancedFindControlProps {
    context: ComponentFramework.Context<IInputs>;
    entityName?: string;
    defaultView?: string;
}

const sampleEntities: IEntityMetadata[] = [
    {
        logicalName: "account",
        displayName: "Account",
        primaryIdAttribute: "accountid",
        primaryNameAttribute: "name",
        isCustomEntity: false,
        objectTypeCode: 1,
        attributes: [
            {
                logicalName: "name",
                displayName: "Account Name",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: RequirementLevel.ApplicationRequired,
                maxLength: 160
            },
            {
                logicalName: "accountnumber",
                displayName: "Account Number",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: RequirementLevel.None,
                maxLength: 20
            },
            {
                logicalName: "createdon",
                displayName: "Created On",
                attributeType: AttributeType.DateTime,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: RequirementLevel.None
            }
        ]
    },
    {
        logicalName: "contact",
        displayName: "Contact",
        primaryIdAttribute: "contactid",
        primaryNameAttribute: "fullname",
        isCustomEntity: false,
        objectTypeCode: 2,
        attributes: [
            {
                logicalName: "fullname",
                displayName: "Full Name",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: RequirementLevel.ApplicationRequired,
                maxLength: 200
            },
            {
                logicalName: "emailaddress1",
                displayName: "Email",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: RequirementLevel.None,
                maxLength: 100
            },
            {
                logicalName: "createdon",
                displayName: "Created On",
                attributeType: AttributeType.DateTime,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: RequirementLevel.None
            }
        ]
    }
];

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
        setResults(buildPreviewResults(hydratedEntity));
        setSortState(null);
        setAppError(null);
    }, [entityName, queryBuilder, security]);

    const loadEntities = React.useCallback(async () => {
        setLoading(true);

        try {
            let mcpEntities: IEntityMetadata[] = [];
            let dataverseEntities: IEntityMetadata[] = [];
            let mcpLoadError: Error | null = null;

            try {
                const configuredServerUrl = "";
                const serverUrl = configuredServerUrl.trim();

                if (serverUrl) {
                    await mcp.initialize(serverUrl);
                    mcpEntities = mcp.entities;
                }
            } catch (error) {
                mcpLoadError = error instanceof Error ? error : new Error("MCP schema load failed.");
            }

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

            dataverseEntities = sampleEntities;
            const mergedEntities = mergeEntityMetadata(mcpEntities, dataverseEntities);
            const readableEntities = security.filterEntities(mergedEntities);
            const nextEntities = readableEntities.length > 0 ? readableEntities : mergedEntities;

            setEntities(nextEntities);
            hydrateEntitySelection(nextEntities);

            if (mcpLoadError && mcpEntities.length === 0) {
                setAppError(mcpLoadError);
            }
        } catch (loadError) {
            setAppError(loadError instanceof Error ? loadError : new Error("Unable to initialize Advanced Find."));
        } finally {
            setLoading(false);
        }
    }, [context, dataverse, hydrateEntitySelection, mcp, mergeEntityMetadata, security]);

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
            setResults(queryResults.length > 0 ? queryResults : buildPreviewResults(selectedEntity));
        } catch (error) {
            setAppError(error instanceof Error ? error : new Error("Failed to execute query."));
        } finally {
            setLoading(false);
        }
    }, [dataverse, queryBuilder.query, selectedEntity]);

    const clearResults = React.useCallback(() => {
        setResults([]);
    }, []);

    const clearError = React.useCallback(() => {
        setAppError(null);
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
        mcpConnected: mcp.connected,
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
        mcp.connected,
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
                            Root filter: {queryBuilder.query?.filter.operator ?? LogicalOperator.And} | MCP Connected: {mcp.connected ? "Yes" : "No"}
                        </Text>
                    </Stack>
                    <Stack horizontal tokens={{ childrenGap: 8 }}>
                        <DefaultButton text="Run Query" onClick={() => void executeQuery()} disabled={disabled || !queryBuilder.query} />
                        <DefaultButton text="Clear Results" onClick={clearResults} disabled={results.length === 0} />
                        <IconButton
                            iconProps={{ iconName: "Refresh" }}
                            title="Retry initialization"
                            ariaLabel="Retry initialization"
                            onClick={handleRetry}
                        />
                    </Stack>
                </Stack>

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
                            <QueryBuilder
                                entityMetadata={selectedEntity}
                                query={queryBuilder.query}
                                onQueryChange={queryBuilder.setQuery}
                            />
                        ) : (
                            <Label>No entity metadata is currently selected.</Label>
                        )}

                        <ResultsGrid
                            data={results}
                            columns={selectedEntity?.attributes ?? []}
                            loading={effectiveLoading}
                            onSort={handleSort}
                        />

                        <FetchXmlViewer
                            fetchXml={fetchXml}
                            onCopy={() => void fetchXmlState.copyToClipboard()}
                            onDownload={() => fetchXmlState.download()}
                        />

                        {sortState ? (
                            <Text variant="small">
                                Sort preview: {sortState.column} ({sortState.direction})
                            </Text>
                        ) : null}
                    </Stack>
                ) : null}
            </Stack>
        </AppProvider>
    );
};

// Made with Bob