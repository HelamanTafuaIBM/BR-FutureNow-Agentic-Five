import React from "react";
import ReactDOM from "react-dom";
import {
    DefaultButton,
    PrimaryButton,
    Dropdown,
    IDropdownOption,
    Label,
    MessageBar,
    MessageBarType,
    Spinner,
    SpinnerSize,
    Stack,
    Text,
    Toggle,
    Icon
} from "@fluentui/react";

import { standaloneApi } from "./api/server";
// Authentication temporarily disabled - uncomment to re-enable
// import { initializeMsal, signIn, signOut, isAuthenticated, getUserInfo } from "./services/authService";
// import { isAuthConfigured } from "./config/authConfig";
import { createDefaultQuery } from "./mockData";
import {
    AttributeType,
    ConditionOperator,
    IEntityMetadata,
    IQueryCondition,
    IQueryDefinition,
    IQueryExecutionResult,
    LogicalOperator
} from "./types";
import {
    buildFetchXml,
    createCondition,
    formatDisplayValue,
    formatXml,
    removeGroupById,
    updateGroup,
    validateQueryDefinitionAgainstEntity
} from "./queryUtils";

const nullOperators = new Set<ConditionOperator>([
    ConditionOperator.Null,
    ConditionOperator.NotNull
]);

const multiValueOperators = new Set<ConditionOperator>([
    ConditionOperator.In,
    ConditionOperator.NotIn
]);

const operatorLabels: Record<ConditionOperator, string> = {
    [ConditionOperator.Equal]: "Equals",
    [ConditionOperator.NotEqual]: "Not Equals",
    [ConditionOperator.Contains]: "Contains",
    [ConditionOperator.DoesNotContain]: "Does Not Contain",
    [ConditionOperator.BeginsWith]: "Begins With",
    [ConditionOperator.EndsWith]: "Ends With",
    [ConditionOperator.GreaterThan]: "Greater Than",
    [ConditionOperator.GreaterEqual]: "Greater or Equal",
    [ConditionOperator.LessThan]: "Less Than",
    [ConditionOperator.LessEqual]: "Less or Equal",
    [ConditionOperator.In]: "In",
    [ConditionOperator.NotIn]: "Not In",
    [ConditionOperator.Null]: "Is Null",
    [ConditionOperator.NotNull]: "Is Not Null",
    [ConditionOperator.On]: "On",
    [ConditionOperator.Before]: "Before",
    [ConditionOperator.After]: "After",
    [ConditionOperator.Between]: "Between",
    [ConditionOperator.OnOrAfter]: "On or After",
    [ConditionOperator.OnOrBefore]: "On or Before",
    [ConditionOperator.LastXHours]: "Last X Hours",
    [ConditionOperator.NextXHours]: "Next X Hours",
    [ConditionOperator.LastXDays]: "Last X Days",
    [ConditionOperator.NextXDays]: "Next X Days",
    [ConditionOperator.LastXWeeks]: "Last X Weeks",
    [ConditionOperator.NextXWeeks]: "Next X Weeks",
    [ConditionOperator.LastXMonths]: "Last X Months",
    [ConditionOperator.NextXMonths]: "Next X Months",
    [ConditionOperator.LastXYears]: "Last X Years",
    [ConditionOperator.NextXYears]: "Next X Years",
    [ConditionOperator.Today]: "Today",
    [ConditionOperator.Yesterday]: "Yesterday",
    [ConditionOperator.Tomorrow]: "Tomorrow",
    [ConditionOperator.ThisWeek]: "This Week",
    [ConditionOperator.LastWeek]: "Last Week",
    [ConditionOperator.NextWeek]: "Next Week",
    [ConditionOperator.ThisMonth]: "This Month",
    [ConditionOperator.LastMonth]: "Last Month",
    [ConditionOperator.NextMonth]: "Next Month",
    [ConditionOperator.ThisYear]: "This Year",
    [ConditionOperator.LastYear]: "Last Year",
    [ConditionOperator.NextYear]: "Next Year",
    [ConditionOperator.ThisFiscalYear]: "This Fiscal Year",
    [ConditionOperator.LastFiscalYear]: "Last Fiscal Year",
    [ConditionOperator.NextFiscalYear]: "Next Fiscal Year",
    [ConditionOperator.InFiscalYear]: "In Fiscal Year",
    [ConditionOperator.ThisFiscalPeriod]: "This Fiscal Period",
    [ConditionOperator.LastFiscalPeriod]: "Last Fiscal Period",
    [ConditionOperator.NextFiscalPeriod]: "Next Fiscal Period",
    [ConditionOperator.InFiscalPeriod]: "In Fiscal Period",
    [ConditionOperator.InOrBeforeFiscalPeriod]: "In or Before Fiscal Period",
    [ConditionOperator.InOrAfterFiscalPeriod]: "In or After Fiscal Period",
    [ConditionOperator.OlderThanXDays]: "Older Than X Days",
    [ConditionOperator.OlderThanXMonths]: "Older Than X Months",
    [ConditionOperator.OlderThanXYears]: "Older Than X Years"
};

function getSupportedOperators(attributeType: AttributeType): ConditionOperator[] {
    switch (attributeType) {
        case AttributeType.String:
        case AttributeType.Memo:
            return [
                ConditionOperator.Equal,
                ConditionOperator.NotEqual,
                ConditionOperator.Contains,
                ConditionOperator.BeginsWith,
                ConditionOperator.EndsWith,
                ConditionOperator.DoesNotContain,
                ConditionOperator.Null,
                ConditionOperator.NotNull
            ];
        case AttributeType.Integer:
        case AttributeType.BigInt:
        case AttributeType.Decimal:
        case AttributeType.Double:
        case AttributeType.Money:
            return [
                ConditionOperator.Equal,
                ConditionOperator.NotEqual,
                ConditionOperator.GreaterThan,
                ConditionOperator.LessThan,
                ConditionOperator.GreaterEqual,
                ConditionOperator.LessEqual,
                ConditionOperator.Null,
                ConditionOperator.NotNull
            ];
        case AttributeType.DateTime:
            return [
                ConditionOperator.On,
                ConditionOperator.Before,
                ConditionOperator.After,
                ConditionOperator.OnOrAfter,
                ConditionOperator.OnOrBefore,
                ConditionOperator.LastXDays,
                ConditionOperator.NextXDays,
                ConditionOperator.Today,
                ConditionOperator.Yesterday,
                ConditionOperator.Tomorrow,
                ConditionOperator.Null,
                ConditionOperator.NotNull
            ];
        case AttributeType.Boolean:
            return [
                ConditionOperator.Equal,
                ConditionOperator.NotEqual,
                ConditionOperator.Null,
                ConditionOperator.NotNull
            ];
        case AttributeType.Picklist:
        case AttributeType.MultiSelectPicklist:
            return [
                ConditionOperator.Equal,
                ConditionOperator.NotEqual,
                ConditionOperator.In,
                ConditionOperator.NotIn,
                ConditionOperator.Null,
                ConditionOperator.NotNull
            ];
        default:
            return [
                ConditionOperator.Equal,
                ConditionOperator.NotEqual,
                ConditionOperator.Null,
                ConditionOperator.NotNull
            ];
    }
}

interface IConditionRowProps {
    condition: IQueryCondition;
    entity: IEntityMetadata;
    onChange: (updates: Partial<IQueryCondition>) => void;
    onRemove: () => void;
}

const ConditionRow: React.FC<IConditionRowProps> = ({
    condition,
    entity,
    onChange,
    onRemove
}) => {
    const selectedAttribute = entity.attributes.find((attribute) => attribute.logicalName === condition.attributeName) ?? entity.attributes[0];
    const operatorOptions: IDropdownOption[] = getSupportedOperators(selectedAttribute?.attributeType ?? AttributeType.String).map((operator) => ({
        key: operator,
        text: operatorLabels[operator]
    }));

    const attributeOptions: IDropdownOption[] = entity.attributes.map((attribute) => ({
        key: attribute.logicalName,
        text: `${attribute.displayName} (${attribute.logicalName})`
    }));

    const renderValueEditor = (): React.ReactNode => {
        if (!selectedAttribute || nullOperators.has(condition.operator)) {
            return <Text variant="small">No value required.</Text>;
        }

        if (selectedAttribute.attributeType === AttributeType.Boolean) {
            return (
                <Toggle
                    inlineLabel={true}
                    label="Value"
                    checked={Boolean(condition.value)}
                    onText="Yes"
                    offText="No"
                    onChange={(_event, checked) => onChange({ value: Boolean(checked) })}
                />
            );
        }

        if (selectedAttribute.attributeType === AttributeType.Picklist || selectedAttribute.attributeType === AttributeType.MultiSelectPicklist) {
            const options = (selectedAttribute.options ?? []).map((option) => ({
                key: option.value,
                text: option.label
            }));

            if (multiValueOperators.has(condition.operator)) {
                return (
                    <Dropdown
                        label="Values"
                        multiSelect={true}
                        selectedKeys={Array.isArray(condition.values) ? condition.values.map((value) => Number(value)) : []}
                        options={options}
                        onChange={(_event, option) => {
                            if (!option) {
                                return;
                            }

                            const currentValues = new Set<number>(
                                Array.isArray(condition.values) ? condition.values.map((value) => Number(value)) : []
                            );

                            if (option.selected) {
                                currentValues.add(Number(option.key));
                            } else {
                                currentValues.delete(Number(option.key));
                            }

                            onChange({
                                values: Array.from(currentValues),
                                value: undefined
                            });
                        }}
                        styles={{ root: { minWidth: 220 } }}
                    />
                );
            }

            return (
                <Dropdown
                    label="Value"
                    selectedKey={typeof condition.value === "number" ? condition.value : undefined}
                    options={options}
                    onChange={(_event, option) => onChange({ value: option ? Number(option.key) : undefined })}
                    styles={{ root: { minWidth: 220 } }}
                />
            );
        }

        if (selectedAttribute.attributeType === AttributeType.DateTime) {
            return (
                <input
                    type="date"
                    value={typeof condition.value === "string" ? condition.value.slice(0, 10) : ""}
                    onChange={(event) => onChange({ value: event.target.value })}
                    style={{
                        minWidth: 220,
                        padding: 8,
                        border: "1px solid #c8c6c4",
                        borderRadius: 2
                    }}
                />
            );
        }

        if (multiValueOperators.has(condition.operator)) {
            return (
                <textarea
                    value={Array.isArray(condition.values) ? condition.values.join(", ") : ""}
                    onChange={(event) => {
                        const values = event.target.value
                            .split(",")
                            .map((value) => value.trim())
                            .filter((value) => value.length > 0);

                        onChange({
                            values,
                            value: undefined
                        });
                    }}
                    rows={2}
                    style={{
                        minWidth: 220,
                        padding: 8,
                        border: "1px solid #c8c6c4",
                        borderRadius: 2,
                        fontFamily: "Segoe UI, sans-serif"
                    }}
                />
            );
        }

        return (
            <input
                type="text"
                value={condition.value === undefined || condition.value === null ? "" : String(condition.value)}
                onChange={(event) => onChange({ value: event.target.value })}
                style={{
                    minWidth: 220,
                    padding: 8,
                    border: "1px solid #c8c6c4",
                    borderRadius: 2
                }}
            />
        );
    };

    return (
        <Stack
            horizontal
            wrap
            verticalAlign="end"
            tokens={{ childrenGap: 12 }}
            styles={{ root: { padding: 12, border: "1px solid #edebe9", borderRadius: 4 } }}
        >
            <Dropdown
                label="Column"
                selectedKey={condition.attributeName}
                options={attributeOptions}
                onChange={(_event, option) => {
                    const nextAttribute = entity.attributes.find((attribute) => attribute.logicalName === option?.key) ?? entity.attributes[0];
                    const nextOperator = getSupportedOperators(nextAttribute?.attributeType ?? AttributeType.String)[0] ?? ConditionOperator.Equal;

                    onChange({
                        attributeName: String(option?.key ?? entity.primaryNameAttribute),
                        operator: nextOperator,
                        value: "",
                        values: undefined
                    });
                }}
                styles={{ root: { minWidth: 260 } }}
            />
            <Dropdown
                label="Operator"
                selectedKey={condition.operator}
                options={operatorOptions}
                onChange={(_event, option) => onChange({
                    operator: option?.key as ConditionOperator,
                    value: "",
                    values: undefined
                })}
                styles={{ root: { minWidth: 220 } }}
            />
            <Stack tokens={{ childrenGap: 4 }}>
                <Label>Value</Label>
                {renderValueEditor()}
            </Stack>
            <DefaultButton text="Remove" onClick={onRemove} />
        </Stack>
    );
};

interface IConditionGroupProps {
    group: IQueryDefinition["filter"];
    entity: IEntityMetadata;
    isRoot?: boolean;
    onQueryChange: (query: IQueryDefinition) => void;
    query: IQueryDefinition;
}

const ConditionGroup: React.FC<IConditionGroupProps> = ({
    group,
    entity,
    isRoot = false,
    onQueryChange,
    query
}) => {
    const handleAddCondition = React.useCallback(() => {
        onQueryChange({
            ...query,
            filter: updateGroup(query.filter, group.id, (matchedGroup) => ({
                ...matchedGroup,
                conditions: [...matchedGroup.conditions, createCondition(entity)]
            }))
        });
    }, [entity, group.id, onQueryChange, query]);

    const handleAddGroup = React.useCallback(() => {
        onQueryChange({
            ...query,
            filter: updateGroup(query.filter, group.id, (matchedGroup) => ({
                ...matchedGroup,
                groups: [
                    ...(matchedGroup.groups ?? []),
                    {
                        id: `group-${Math.random().toString(36).slice(2, 10)}`,
                        operator: LogicalOperator.And,
                        conditions: [createCondition(entity)],
                        groups: []
                    }
                ]
            }))
        });
    }, [entity, group.id, onQueryChange, query]);

    const handleToggleOperator = React.useCallback(() => {
        onQueryChange({
            ...query,
            filter: updateGroup(query.filter, group.id, (matchedGroup) => ({
                ...matchedGroup,
                operator: matchedGroup.operator === LogicalOperator.And ? LogicalOperator.Or : LogicalOperator.And
            }))
        });
    }, [group.id, onQueryChange, query]);

    const handleRemoveGroup = React.useCallback(() => {
        if (isRoot) {
            return;
        }

        onQueryChange({
            ...query,
            filter: removeGroupById(query.filter, group.id)
        });
    }, [group.id, isRoot, onQueryChange, query]);

    return (
        <Stack
            tokens={{ childrenGap: 12, padding: 12 }}
            styles={{
                root: {
                    border: "1px solid #c8c6c4",
                    borderRadius: 6,
                    background: isRoot ? "#faf9f8" : "#ffffff"
                }
            }}
        >
            <Stack horizontal horizontalAlign="space-between" verticalAlign="center" wrap>
                <Stack tokens={{ childrenGap: 4 }}>
                    <Text variant="mediumPlus">{isRoot ? "Root Group" : "Condition Group"}</Text>
                    <Text variant="small">Group ID: {group.id}</Text>
                </Stack>
                <Stack horizontal verticalAlign="center" tokens={{ childrenGap: 8 }}>
                    <Toggle
                        inlineLabel={true}
                        label="Logic"
                        onText="OR"
                        offText="AND"
                        checked={group.operator === LogicalOperator.Or}
                        onChange={handleToggleOperator}
                    />
                    {!isRoot ? <DefaultButton text="Remove Group" onClick={handleRemoveGroup} /> : null}
                </Stack>
            </Stack>

            {group.conditions.map((condition) => (
                <ConditionRow
                    key={condition.id}
                    condition={condition}
                    entity={entity}
                    onChange={(updates) => {
                        onQueryChange({
                            ...query,
                            filter: updateGroup(query.filter, group.id, (matchedGroup) => ({
                                ...matchedGroup,
                                conditions: matchedGroup.conditions.map((item) =>
                                    item.id === condition.id ? { ...item, ...updates } : item
                                )
                            }))
                        });
                    }}
                    onRemove={() => {
                        onQueryChange({
                            ...query,
                            filter: updateGroup(query.filter, group.id, (matchedGroup) => {
                                const nextConditions = matchedGroup.conditions.filter((item) => item.id !== condition.id);

                                return {
                                    ...matchedGroup,
                                    conditions: nextConditions.length > 0 ? nextConditions : matchedGroup.conditions
                                };
                            })
                        });
                    }}
                />
            ))}

            {(group.groups ?? []).map((childGroup) => (
                <ConditionGroup
                    key={childGroup.id}
                    group={childGroup}
                    entity={entity}
                    query={query}
                    onQueryChange={onQueryChange}
                />
            ))}

            <Stack horizontal wrap tokens={{ childrenGap: 8 }}>
                <DefaultButton text="Add Condition" onClick={handleAddCondition} />
                <DefaultButton text="Add Group" onClick={handleAddGroup} />
            </Stack>
        </Stack>
    );
};

function App() {
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [entities, setEntities] = React.useState<IEntityMetadata[]>([]);
    const [selectedEntityName, setSelectedEntityName] = React.useState<string>("");
    const [query, setQuery] = React.useState<IQueryDefinition | null>(null);
    const [result, setResult] = React.useState<IQueryExecutionResult | null>(null);
    const [healthMode, setHealthMode] = React.useState<string>("configured");
    const [validationErrors, setValidationErrors] = React.useState<string[]>([]);
    // Authentication temporarily disabled
    // const [authInitialized, setAuthInitialized] = React.useState(false);
    // const [userInfo, setUserInfo] = React.useState<{ username: string; name: string; email: string } | null>(null);

    const selectedEntity = React.useMemo(
        () => entities.find((entity) => entity.logicalName === selectedEntityName) ?? null,
        [entities, selectedEntityName]
    );

    const entityOptions = React.useMemo<IDropdownOption[]>(
        () => entities.map((entity) => ({
            key: entity.logicalName,
            text: `${entity.displayName} (${entity.logicalName})`
        })),
        [entities]
    );

    // Authentication temporarily disabled - uncomment to re-enable
    // React.useEffect(() => {
    //     const initAuth = async () => {
    //         try {
    //             await initializeMsal();
    //             setAuthInitialized(true);
    //
    //             // Update auth status in API
    //             const configured = isAuthConfigured();
    //             const authenticated = isAuthenticated();
    //             standaloneApi.setAuthStatus(configured, authenticated);
    //
    //             // Update user info if authenticated
    //             if (authenticated) {
    //                 setUserInfo(getUserInfo());
    //             }
    //         } catch (error) {
    //             console.error("[App] Failed to initialize MSAL:", error);
    //             setError("Failed to initialize authentication");
    //         }
    //     };
    //
    //     void initAuth();
    // }, []);

    const loadApp = React.useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const [health, schema] = await Promise.all([
                standaloneApi.getHealth(),
                standaloneApi.getSchema()
            ]);

            setHealthMode(standaloneApi.isUsingMockData() ? "mock" : "configured");
            setEntities(schema.entities);

            const initialEntity = schema.entities[0];
            if (initialEntity) {
                setSelectedEntityName(initialEntity.logicalName);
                setQuery(createDefaultQuery(initialEntity));
                setResult(null);
                setValidationErrors([]);
            }
        } catch (loadError) {
            setError(loadError instanceof Error ? loadError.message : "Failed to initialize standalone app.");
        } finally {
            setLoading(false);
        }
    }, []);

    // Load app immediately without waiting for auth
    React.useEffect(() => {
        void loadApp();
    }, [loadApp]);

    // Authentication handlers temporarily disabled - uncomment to re-enable
    // const handleSignIn = React.useCallback(async () => {
    //     try {
    //         setLoading(true);
    //         setError(null);
    //         await signIn();
    //         setUserInfo(getUserInfo());
    //
    //         // Update auth status in API
    //         standaloneApi.setAuthStatus(isAuthConfigured(), true);
    //
    //         await loadApp();
    //     } catch (error) {
    //         setError(error instanceof Error ? error.message : "Sign in failed");
    //     } finally {
    //         setLoading(false);
    //     }
    // }, [loadApp]);

    // const handleSignOut = React.useCallback(async () => {
    //     try {
    //         setLoading(true);
    //         await signOut();
    //         setUserInfo(null);
    //
    //         // Update auth status in API
    //         standaloneApi.setAuthStatus(isAuthConfigured(), false);
    //
    //         await loadApp();
    //     } catch (error) {
    //         setError(error instanceof Error ? error.message : "Sign out failed");
    //     } finally {
    //         setLoading(false);
    //     }
    // }, [loadApp]);

    const handleEntityChange = React.useCallback((entityName: string) => {
        const nextEntity = entities.find((entity) => entity.logicalName === entityName);
        if (!nextEntity) {
            return;
        }

        setSelectedEntityName(entityName);
        setQuery(createDefaultQuery(nextEntity));
        setResult(null);
        setValidationErrors([]);
    }, [entities]);

    const handleValidate = React.useCallback(() => {
        if (!query || !selectedEntity) {
            return;
        }

        const validation = validateQueryDefinitionAgainstEntity(query, selectedEntity);
        setValidationErrors(validation.errors);
    }, [query, selectedEntity]);

    const handleRunQuery = React.useCallback(async () => {
        if (!query || !selectedEntity) {
            return;
        }

        const validation = validateQueryDefinitionAgainstEntity(query, selectedEntity);
        setValidationErrors(validation.errors);

        if (!validation.isValid) {
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const executionResult = await standaloneApi.executeQuery({
                query,
                entityMetadata: selectedEntity
            });
            setResult(executionResult);
        } catch (executionError) {
            setError(executionError instanceof Error ? executionError.message : "Query execution failed.");
        } finally {
            setLoading(false);
        }
    }, [query, selectedEntity]);

    const fetchXml = React.useMemo(() => {
        if (!query) {
            return "";
        }

        try {
            return formatXml(buildFetchXml(query));
        } catch {
            return "";
        }
    }, [query]);

    return (
        <Stack
            tokens={{ childrenGap: 16, padding: 20 }}
            styles={{ root: { fontFamily: "Segoe UI, sans-serif", minHeight: "100vh", background: "#f3f2f1" } }}
        >
            <Stack
                horizontal
                horizontalAlign="space-between"
                verticalAlign="center"
                wrap
                styles={{
                    root: {
                        background: "#ffffff",
                        borderRadius: 8,
                        padding: 16,
                        border: "1px solid #edebe9"
                    }
                }}
            >
                <Stack tokens={{ childrenGap: 4 }}>
                    <Text variant="xLarge">Advanced Find Standalone</Text>
                    <Text variant="small">Build role-aware Dataverse queries for Dynamics 365 without PCF or Canvas hosting.</Text>
                    <Text variant="small">Running in Mock Data Mode with 500 records per entity</Text>
                    <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
                        <Text variant="small">Connection mode: {healthMode}</Text>
                    </Stack>
                </Stack>
                <Stack horizontal tokens={{ childrenGap: 8 }} wrap>
                    {/* Authentication buttons temporarily disabled - uncomment to re-enable */}
                    {/* {isAuthConfigured() && !isAuthenticated() && (
                        <PrimaryButton
                            text="Sign In to Dynamics"
                            iconProps={{ iconName: "Signin" }}
                            onClick={() => void handleSignIn()}
                            disabled={loading}
                        />
                    )}
                    {isAuthenticated() && (
                        <DefaultButton
                            text="Sign Out"
                            iconProps={{ iconName: "SignOut" }}
                            onClick={() => void handleSignOut()}
                            disabled={loading}
                        />
                    )} */}
                    <DefaultButton text="Reload" onClick={() => void loadApp()} disabled={loading} />
                    <DefaultButton text="Validate Query" onClick={handleValidate} disabled={!query || !selectedEntity} />
                    <DefaultButton text="Run Query" onClick={() => void handleRunQuery()} disabled={!query || !selectedEntity || loading} />
                </Stack>
            </Stack>

            {/* Authentication warning temporarily disabled */}
            {/* {!isAuthConfigured() && (
                <MessageBar messageBarType={MessageBarType.warning} isMultiline={true}>
                    <strong>Authentication not configured.</strong> Running in mock mode. To connect to Dynamics 365, create a <code>.env</code> file with your Azure AD app registration details. See README for instructions.
                </MessageBar>
            )} */}
            <MessageBar messageBarType={MessageBarType.info} isMultiline={true}>
                <strong>Running in Mock Data Mode.</strong> Using 500 Dataverse-compliant sample records per entity. Authentication is temporarily disabled.
            </MessageBar>

            {error ? (
                <MessageBar messageBarType={MessageBarType.error} isMultiline={true}>
                    {error}
                </MessageBar>
            ) : null}

            {validationErrors.length > 0 ? (
                <MessageBar messageBarType={MessageBarType.error} isMultiline={true}>
                    {validationErrors.join(" ")}
                </MessageBar>
            ) : null}

            {loading ? <Spinner label="Loading standalone Advanced Find..." size={SpinnerSize.large} /> : null}

            {!loading && selectedEntity && query ? (
                <Stack tokens={{ childrenGap: 16 }}>
                    <Stack
                        horizontal
                        wrap
                        tokens={{ childrenGap: 16 }}
                        styles={{
                            root: {
                                background: "#ffffff",
                                borderRadius: 8,
                                padding: 16,
                                border: "1px solid #edebe9"
                            }
                        }}
                    >
                        <Dropdown
                            label="Entity"
                            selectedKey={selectedEntityName}
                            options={entityOptions}
                            onChange={(_event, option) => handleEntityChange(String(option?.key ?? ""))}
                            styles={{ root: { minWidth: 320 } }}
                        />
                        <Stack tokens={{ childrenGap: 4 }}>
                            <Label>Query Settings</Label>
                            <Text variant="small">Columns: {query.columns.join(", ")}</Text>
                            <Text variant="small">Top: {query.top ?? "Not set"}</Text>
                            <Text variant="small">Distinct: {query.distinct ? "Yes" : "No"}</Text>
                        </Stack>
                    </Stack>

                    <Stack
                        tokens={{ childrenGap: 12 }}
                        styles={{
                            root: {
                                background: "#ffffff",
                                borderRadius: 8,
                                padding: 16,
                                border: "1px solid #edebe9"
                            }
                        }}
                    >
                        <Text variant="large">Query Builder</Text>
                        <ConditionGroup
                            group={query.filter}
                            entity={selectedEntity}
                            isRoot={true}
                            query={query}
                            onQueryChange={setQuery}
                        />
                    </Stack>

                    <Stack
                        horizontal
                        wrap
                        tokens={{ childrenGap: 16 }}
                    >
                        <Stack
                            grow={1}
                            styles={{
                                root: {
                                    background: "#ffffff",
                                    borderRadius: 8,
                                    padding: 16,
                                    border: "1px solid #edebe9",
                                    minWidth: 420
                                }
                            }}
                        >
                            <Text variant="large">FetchXML Preview</Text>
                            <pre
                                style={{
                                    marginTop: 12,
                                    background: "#faf9f8",
                                    border: "1px solid #edebe9",
                                    borderRadius: 4,
                                    padding: 12,
                                    overflow: "auto",
                                    maxHeight: 420,
                                    whiteSpace: "pre-wrap",
                                    fontFamily: "Consolas, 'Courier New', monospace",
                                    fontSize: 12
                                }}
                            >
                                {fetchXml || "No FetchXML generated yet."}
                            </pre>
                        </Stack>

                        <Stack
                            grow={1}
                            styles={{
                                root: {
                                    background: "#ffffff",
                                    borderRadius: 8,
                                    padding: 16,
                                    border: "1px solid #edebe9",
                                    minWidth: 420
                                }
                            }}
                        >
                            <Text variant="large">Results</Text>
                            {result ? (
                                <Stack tokens={{ childrenGap: 8 }} styles={{ root: { marginTop: 12 } }}>
                                    <Text variant="small">Records: {result.totalCount}</Text>
                                    <Text variant="small">Execution Time: {result.executionTime} ms</Text>
                                    <Text variant="small">Query Hash: {result.queryHash}</Text>
                                    <div style={{ overflowX: "auto" }}>
                                        <table
                                            style={{
                                                width: "100%",
                                                borderCollapse: "collapse",
                                                marginTop: 8
                                            }}
                                        >
                                            <thead>
                                                <tr>
                                                    {selectedEntity.attributes.slice(0, 4).map((attribute) => (
                                                        <th
                                                            key={attribute.logicalName}
                                                            style={{
                                                                textAlign: "left",
                                                                borderBottom: "1px solid #edebe9",
                                                                padding: "8px 6px",
                                                                fontSize: 12
                                                            }}
                                                        >
                                                            {attribute.displayName}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {result.records.map((record, index) => (
                                                    <tr key={`row-${index}`}>
                                                        {selectedEntity.attributes.slice(0, 4).map((attribute) => (
                                                            <td
                                                                key={`${index}-${attribute.logicalName}`}
                                                                style={{
                                                                    borderBottom: "1px solid #f3f2f1",
                                                                    padding: "8px 6px",
                                                                    fontSize: 12
                                                                }}
                                                            >
                                                                {formatDisplayValue(record[attribute.logicalName], attribute)}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </Stack>
                            ) : (
                                <Text variant="small" styles={{ root: { marginTop: 12 } }}>
                                    Run a query to preview results.
                                </Text>
                            )}
                        </Stack>
                    </Stack>
                </Stack>
            ) : null}
        </Stack>
    );
}

ReactDOM.render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
    document.getElementById("root")
);

// Made with Bob
