import * as React from "react";
import { DefaultButton, IconButton, Stack, Text, Toggle } from "@fluentui/react";

import { IAttributeMetadata, IQueryCondition, IQueryGroup, LogicalOperator } from "../types";
import { ConditionRow } from "./ConditionRow";

export interface IConditionGroupProps {
    group: IQueryGroup;
    attributes: IAttributeMetadata[];
    isRoot?: boolean;
    onAddCondition: (groupId: string) => void;
    onAddGroup: (groupId: string) => void;
    onRemoveGroup: (groupId: string) => void;
    onToggleOperator: (groupId: string) => void;
    onConditionChange: (groupId: string, conditionId: string, updates: Partial<IQueryCondition>) => void;
    onConditionRemove: (groupId: string, conditionId: string) => void;
}

export const ConditionGroup: React.FC<IConditionGroupProps> = ({
    group,
    attributes,
    isRoot = false,
    onAddCondition,
    onAddGroup,
    onRemoveGroup,
    onToggleOperator,
    onConditionChange,
    onConditionRemove
}) => {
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
            aria-label={isRoot ? "Root condition group" : "Nested condition group"}
        >
            <Stack horizontal horizontalAlign="space-between" verticalAlign="center" wrap tokens={{ childrenGap: 8 }}>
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
                        onChange={() => onToggleOperator(group.id)}
                    />
                    {!isRoot ? (
                        <IconButton
                            iconProps={{ iconName: "Delete" }}
                            title="Remove group"
                            ariaLabel="Remove condition group"
                            onClick={() => onRemoveGroup(group.id)}
                        />
                    ) : null}
                </Stack>
            </Stack>

            {group.conditions.map((condition) => (
                <ConditionRow
                    key={condition.id}
                    condition={condition}
                    attributes={attributes}
                    onConditionChange={(updates) => onConditionChange(group.id, condition.id, updates)}
                    onRemove={() => onConditionRemove(group.id, condition.id)}
                />
            ))}

            {(group.groups ?? []).map((childGroup) => (
                <ConditionGroup
                    key={childGroup.id}
                    group={childGroup}
                    attributes={attributes}
                    onAddCondition={onAddCondition}
                    onAddGroup={onAddGroup}
                    onRemoveGroup={onRemoveGroup}
                    onToggleOperator={onToggleOperator}
                    onConditionChange={onConditionChange}
                    onConditionRemove={onConditionRemove}
                />
            ))}

            <Stack horizontal wrap tokens={{ childrenGap: 8 }}>
                <DefaultButton
                    text="Add Condition"
                    ariaLabel="Add condition to group"
                    onClick={() => onAddCondition(group.id)}
                />
                <DefaultButton
                    text="Add Group"
                    ariaLabel="Add nested group"
                    onClick={() => onAddGroup(group.id)}
                />
            </Stack>
        </Stack>
    );
};

// Made with Bob
