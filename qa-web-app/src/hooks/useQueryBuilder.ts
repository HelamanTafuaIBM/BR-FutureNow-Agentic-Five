import * as React from "react";

import {
    ConditionOperator,
    IEntityMetadata,
    IQueryCondition,
    IQueryDefinition,
    IQueryGroup,
    LogicalOperator
} from "../types";

export interface IUseQueryBuilderResult {
    query: IQueryDefinition | null;
    validationErrors: string[];
    setQuery: (query: IQueryDefinition) => void;
    initializeQuery: (entity: IEntityMetadata) => void;
    addCondition: (groupId?: string, condition?: IQueryCondition) => void;
    updateCondition: (groupId: string, conditionId: string, updates: Partial<IQueryCondition>) => void;
    removeCondition: (groupId: string, conditionId: string) => void;
    addGroup: (parentGroupId?: string) => void;
    removeGroup: (groupId: string) => void;
    toggleGroupOperator: (groupId: string) => void;
    clearQuery: () => void;
    setRootOperator: (operator: LogicalOperator) => void;
    validate: () => boolean;
}

const createId = (prefix: string): string => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

const createCondition = (entityName: string, attributeName: string): IQueryCondition => ({
    id: createId("condition"),
    entityName,
    attributeName,
    operator: ConditionOperator.Equal,
    value: "Sample Value"
});

const createDefaultGroup = (entity: IEntityMetadata): IQueryGroup => ({
    id: createId("group"),
    operator: LogicalOperator.And,
    conditions: [createCondition(entity.logicalName, entity.primaryNameAttribute)],
    groups: []
});

const createDefaultQuery = (entity: IEntityMetadata): IQueryDefinition => ({
    entityName: entity.logicalName,
    columns: [entity.primaryNameAttribute],
    filter: createDefaultGroup(entity)
});

function updateGroup(
    group: IQueryGroup,
    targetGroupId: string,
    update: (matchedGroup: IQueryGroup) => IQueryGroup
): IQueryGroup {
    if (group.id === targetGroupId) {
        return update(group);
    }

    return {
        ...group,
        groups: (group.groups ?? []).map((childGroup) => updateGroup(childGroup, targetGroupId, update))
    };
}

function removeGroupById(group: IQueryGroup, targetGroupId: string): IQueryGroup {
    return {
        ...group,
        groups: (group.groups ?? [])
            .filter((childGroup) => childGroup.id !== targetGroupId)
            .map((childGroup) => removeGroupById(childGroup, targetGroupId))
    };
}

/**
 * Manages Advanced Find query definition state.
 */
export function useQueryBuilder(): IUseQueryBuilderResult {
    const [query, setQueryState] = React.useState<IQueryDefinition | null>(null);
    const [validationErrors, setValidationErrors] = React.useState<string[]>([]);

    const setQuery = React.useCallback((nextQuery: IQueryDefinition) => {
        setQueryState(nextQuery);
        setValidationErrors([]);
    }, []);

    const initializeQuery = React.useCallback((entity: IEntityMetadata) => {
        setQueryState(createDefaultQuery(entity));
        setValidationErrors([]);
    }, []);

    const addCondition = React.useCallback((groupId?: string, condition?: IQueryCondition) => {
        setQueryState((currentQuery) => {
            if (!currentQuery) {
                return currentQuery;
            }

            const targetGroupId = groupId ?? currentQuery.filter.id;
            const nextCondition = condition ?? createCondition(
                currentQuery.entityName,
                currentQuery.columns[0] ?? "name"
            );

            return {
                ...currentQuery,
                filter: updateGroup(currentQuery.filter, targetGroupId, (group) => ({
                    ...group,
                    conditions: [...group.conditions, nextCondition]
                }))
            };
        });
    }, []);

    const updateCondition = React.useCallback((groupId: string, conditionId: string, updates: Partial<IQueryCondition>) => {
        setQueryState((currentQuery) => {
            if (!currentQuery) {
                return currentQuery;
            }

            return {
                ...currentQuery,
                filter: updateGroup(currentQuery.filter, groupId, (group) => ({
                    ...group,
                    conditions: group.conditions.map((condition) =>
                        condition.id === conditionId ? { ...condition, ...updates } : condition
                    )
                }))
            };
        });
    }, []);

    const removeCondition = React.useCallback((groupId: string, conditionId: string) => {
        setQueryState((currentQuery) => {
            if (!currentQuery) {
                return currentQuery;
            }

            return {
                ...currentQuery,
                filter: updateGroup(currentQuery.filter, groupId, (group) => {
                    const nextConditions = group.conditions.filter((condition) => condition.id !== conditionId);

                    return {
                        ...group,
                        conditions: nextConditions.length > 0 ? nextConditions : group.conditions
                    };
                })
            };
        });
    }, []);

    const addGroup = React.useCallback((parentGroupId?: string) => {
        setQueryState((currentQuery) => {
            if (!currentQuery) {
                return currentQuery;
            }

            const targetGroupId = parentGroupId ?? currentQuery.filter.id;
            const nextGroup: IQueryGroup = {
                id: createId("group"),
                operator: LogicalOperator.And,
                conditions: [createCondition(currentQuery.entityName, currentQuery.columns[0] ?? "name")],
                groups: []
            };

            return {
                ...currentQuery,
                filter: updateGroup(currentQuery.filter, targetGroupId, (group) => ({
                    ...group,
                    groups: [...(group.groups ?? []), nextGroup]
                }))
            };
        });
    }, []);

    const removeGroup = React.useCallback((groupId: string) => {
        setQueryState((currentQuery) => {
            if (!currentQuery || currentQuery.filter.id === groupId) {
                return currentQuery;
            }

            return {
                ...currentQuery,
                filter: removeGroupById(currentQuery.filter, groupId)
            };
        });
    }, []);

    const toggleGroupOperator = React.useCallback((groupId: string) => {
        setQueryState((currentQuery) => {
            if (!currentQuery) {
                return currentQuery;
            }

            return {
                ...currentQuery,
                filter: updateGroup(currentQuery.filter, groupId, (group) => ({
                    ...group,
                    operator: group.operator === LogicalOperator.And ? LogicalOperator.Or : LogicalOperator.And
                }))
            };
        });
    }, []);

    const clearQuery = React.useCallback(() => {
        setQueryState((currentQuery) => {
            if (!currentQuery) {
                return currentQuery;
            }

            return {
                ...currentQuery,
                filter: {
                    ...currentQuery.filter,
                    conditions: currentQuery.filter.conditions.slice(0, 1).map((condition) => ({
                        ...condition,
                        operator: ConditionOperator.Equal,
                        value: "",
                        values: undefined
                    })),
                    groups: []
                }
            };
        });
        setValidationErrors([]);
    }, []);

    const setRootOperator = React.useCallback((operator: LogicalOperator) => {
        setQueryState((currentQuery) => {
            if (!currentQuery) {
                return currentQuery;
            }

            return {
                ...currentQuery,
                filter: {
                    ...currentQuery.filter,
                    operator
                }
            };
        });
    }, []);

    const validate = React.useCallback((): boolean => {
        if (!query) {
            setValidationErrors(["Query has not been initialized."]);
            return false;
        }

        const hasConditions = query.filter.conditions.length > 0 || (query.filter.groups?.length ?? 0) > 0;
        const errors = hasConditions ? [] : ["At least one condition is required."];

        setValidationErrors(errors);
        return errors.length === 0;
    }, [query]);

    return {
        query,
        validationErrors,
        setQuery,
        initializeQuery,
        addCondition,
        updateCondition,
        removeCondition,
        addGroup,
        removeGroup,
        toggleGroupOperator,
        clearQuery,
        setRootOperator,
        validate
    };
}

// Made with Bob