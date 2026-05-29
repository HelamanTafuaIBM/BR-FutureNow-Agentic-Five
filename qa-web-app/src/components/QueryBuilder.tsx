import * as React from "react";
import {
    DefaultButton,
    Label,
    MessageBar,
    MessageBarType,
    Stack,
    Text
} from "@fluentui/react";

import { IEntityMetadata, IQueryCondition, IQueryDefinition } from "../types";
import { validateQueryDefinitionAgainstEntity } from "../utils/queryValidator";
import { ConditionGroup } from "./ConditionGroup";

export interface IQueryBuilderProps {
    entityMetadata: IEntityMetadata;
    query: IQueryDefinition;
    onQueryChange: (query: IQueryDefinition) => void;
}

const createId = (prefix: string): string => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

const updateGroup = (
    group: IQueryDefinition["filter"],
    targetGroupId: string,
    update: (matchedGroup: IQueryDefinition["filter"]) => IQueryDefinition["filter"]
): IQueryDefinition["filter"] => {
    if (group.id === targetGroupId) {
        return update(group);
    }

    return {
        ...group,
        groups: (group.groups ?? []).map((childGroup) => updateGroup(childGroup, targetGroupId, update))
    };
};

const removeGroupById = (group: IQueryDefinition["filter"], targetGroupId: string): IQueryDefinition["filter"] => ({
    ...group,
    groups: (group.groups ?? [])
        .filter((childGroup) => childGroup.id !== targetGroupId)
        .map((childGroup) => removeGroupById(childGroup, targetGroupId))
});

/**
 * Provides the Prompt 9 query editing experience with nested groups and validation.
 */
export const QueryBuilder: React.FC<IQueryBuilderProps> = ({
    entityMetadata,
    query,
    onQueryChange
}) => {
    const [validationErrors, setValidationErrors] = React.useState<string[]>([]);

    const createCondition = React.useCallback((): IQueryCondition => ({
        id: createId("condition"),
        entityName: entityMetadata.logicalName,
        attributeName: entityMetadata.attributes[0]?.logicalName ?? entityMetadata.primaryNameAttribute,
        value: "Sample Value",
        operator: "Equal" as IQueryCondition["operator"]
    }), [entityMetadata]);

    const handleAddCondition = React.useCallback((groupId: string) => {
        onQueryChange({
            ...query,
            filter: updateGroup(query.filter, groupId, (group) => ({
                ...group,
                conditions: [...group.conditions, createCondition()]
            }))
        });
    }, [createCondition, onQueryChange, query]);

    const handleConditionChange = React.useCallback((groupId: string, conditionId: string, updates: Partial<IQueryCondition>) => {
        onQueryChange({
            ...query,
            filter: updateGroup(query.filter, groupId, (group) => ({
                ...group,
                conditions: group.conditions.map((condition) =>
                    condition.id === conditionId ? { ...condition, ...updates } : condition
                )
            }))
        });
    }, [onQueryChange, query]);

    const handleRemoveCondition = React.useCallback((groupId: string, conditionId: string) => {
        onQueryChange({
            ...query,
            filter: updateGroup(query.filter, groupId, (group) => {
                const nextConditions = group.conditions.filter((condition) => condition.id !== conditionId);
                return {
                    ...group,
                    conditions: nextConditions.length > 0 ? nextConditions : group.conditions
                };
            })
        });
    }, [onQueryChange, query]);

    const handleAddGroup = React.useCallback((groupId: string) => {
        onQueryChange({
            ...query,
            filter: updateGroup(query.filter, groupId, (group) => ({
                ...group,
                groups: [
                    ...(group.groups ?? []),
                    {
                        id: createId("group"),
                        operator: query.filter.operator,
                        conditions: [createCondition()],
                        groups: []
                    }
                ]
            }))
        });
    }, [createCondition, onQueryChange, query]);

    const handleRemoveGroup = React.useCallback((groupId: string) => {
        if (groupId === query.filter.id) {
            return;
        }

        onQueryChange({
            ...query,
            filter: removeGroupById(query.filter, groupId)
        });
    }, [onQueryChange, query]);

    const handleToggleOperator = React.useCallback((groupId: string) => {
        onQueryChange({
            ...query,
            filter: updateGroup(query.filter, groupId, (group) => ({
                ...group,
                operator: group.operator === "and" ? ("or" as typeof group.operator) : ("and" as typeof group.operator)
            }))
        });
    }, [onQueryChange, query]);

    const handleClear = React.useCallback(() => {
        onQueryChange({
            ...query,
            filter: {
                ...query.filter,
                conditions: [createCondition()],
                groups: []
            }
        });
        setValidationErrors([]);
    }, [createCondition, onQueryChange, query]);

    const handleValidate = React.useCallback(() => {
        const validation = validateQueryDefinitionAgainstEntity(query, entityMetadata);
        setValidationErrors(validation.errors);
    }, [entityMetadata, query]);

    return (
        <Stack
            tokens={{ childrenGap: 12, padding: 12 }}
            styles={{ root: { border: "1px solid #edebe9", borderRadius: 4 } }}
            aria-label="Query builder section"
        >
            <Stack horizontal horizontalAlign="space-between" verticalAlign="center" wrap>
                <Stack tokens={{ childrenGap: 4 }}>
                    <Label>Query Builder</Label>
                    <Text variant="small">
                        Entity: {entityMetadata.displayName} ({entityMetadata.logicalName})
                    </Text>
                </Stack>
                <Stack horizontal tokens={{ childrenGap: 8 }}>
                    <DefaultButton text="Validate Query" onClick={handleValidate} ariaLabel="Validate query" />
                    <DefaultButton text="Clear All" onClick={handleClear} ariaLabel="Clear all conditions" />
                </Stack>
            </Stack>

            {validationErrors.length > 0 ? (
                <MessageBar messageBarType={MessageBarType.error} isMultiline={true}>
                    {validationErrors.join(" ")}
                </MessageBar>
            ) : null}

            <ConditionGroup
                group={query.filter}
                attributes={entityMetadata.attributes}
                isRoot={true}
                onAddCondition={handleAddCondition}
                onAddGroup={handleAddGroup}
                onRemoveGroup={handleRemoveGroup}
                onToggleOperator={handleToggleOperator}
                onConditionChange={handleConditionChange}
                onConditionRemove={handleRemoveCondition}
            />

            <Text variant="small">
                Delivered in this slice: nested groups, dynamic condition editors, root validation, and clear-query workflow.
            </Text>
        </Stack>
    );
};

// Made with Bob