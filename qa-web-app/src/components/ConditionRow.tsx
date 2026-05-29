import * as React from "react";
import {
    DatePicker,
    DefaultButton,
    Dropdown,
    IDropdownOption,
    IconButton,
    MessageBar,
    MessageBarType,
    Stack,
    Text,
    TextField,
    Toggle,
    TooltipHost
} from "@fluentui/react";

import {
    AttributeType,
    ConditionOperator,
    IAttributeMetadata,
    IQueryCondition
} from "../types";
import { ConditionComment } from "./ConditionComment";
import { MultiValueInput } from "./MultiValueInput";
import { validateCondition } from "../utils/conditionValidator";
import { duplicateCondition } from "../utils/conditionOperations";

export interface IConditionRowProps {
    condition: IQueryCondition;
    attributes: IAttributeMetadata[];
    onConditionChange: (updates: Partial<IQueryCondition>) => void;
    onRemove: () => void;
    onDuplicate?: () => void;
    onMoveUp?: () => void;
    onMoveDown?: () => void;
    showValidation?: boolean;
}

const attributeTypeLabels: Record<AttributeType, string> = {
    [AttributeType.String]: "📝 String",
    [AttributeType.Memo]: "📝 Text",
    [AttributeType.Integer]: "🔢 Number",
    [AttributeType.BigInt]: "🔢 Big Number",
    [AttributeType.Decimal]: "🔢 Decimal",
    [AttributeType.Double]: "🔢 Decimal",
    [AttributeType.Money]: "💲 Currency",
    [AttributeType.DateTime]: "📅 Date",
    [AttributeType.Boolean]: "✅ Boolean",
    [AttributeType.Lookup]: "🔗 Lookup",
    [AttributeType.Customer]: "🔗 Customer",
    [AttributeType.Owner]: "🔗 Owner",
    [AttributeType.Picklist]: "📋 Choice",
    [AttributeType.MultiSelectPicklist]: "📋 Multi Choice",
    [AttributeType.Uniqueidentifier]: "🆔 Identifier"
};

const operatorText: Record<ConditionOperator, string> = {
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
    // Date operators - Absolute
    [ConditionOperator.On]: "On",
    [ConditionOperator.Before]: "Before",
    [ConditionOperator.After]: "After",
    [ConditionOperator.Between]: "Between",
    [ConditionOperator.OnOrAfter]: "On or After",
    [ConditionOperator.OnOrBefore]: "On or Before",
    // Date operators - Relative Hours
    [ConditionOperator.LastXHours]: "Last X Hours",
    [ConditionOperator.NextXHours]: "Next X Hours",
    // Date operators - Relative Days
    [ConditionOperator.LastXDays]: "Last X Days",
    [ConditionOperator.NextXDays]: "Next X Days",
    // Date operators - Relative Weeks
    [ConditionOperator.LastXWeeks]: "Last X Weeks",
    [ConditionOperator.NextXWeeks]: "Next X Weeks",
    // Date operators - Relative Months
    [ConditionOperator.LastXMonths]: "Last X Months",
    [ConditionOperator.NextXMonths]: "Next X Months",
    // Date operators - Relative Years
    [ConditionOperator.LastXYears]: "Last X Years",
    [ConditionOperator.NextXYears]: "Next X Years",
    // Date operators - Period Day
    [ConditionOperator.Today]: "Today",
    [ConditionOperator.Yesterday]: "Yesterday",
    [ConditionOperator.Tomorrow]: "Tomorrow",
    // Date operators - Period Week
    [ConditionOperator.ThisWeek]: "This Week",
    [ConditionOperator.LastWeek]: "Last Week",
    [ConditionOperator.NextWeek]: "Next Week",
    // Date operators - Period Month
    [ConditionOperator.ThisMonth]: "This Month",
    [ConditionOperator.LastMonth]: "Last Month",
    [ConditionOperator.NextMonth]: "Next Month",
    // Date operators - Period Year
    [ConditionOperator.ThisYear]: "This Year",
    [ConditionOperator.LastYear]: "Last Year",
    [ConditionOperator.NextYear]: "Next Year",
    // Date operators - Fiscal Year
    [ConditionOperator.ThisFiscalYear]: "This Fiscal Year",
    [ConditionOperator.LastFiscalYear]: "Last Fiscal Year",
    [ConditionOperator.NextFiscalYear]: "Next Fiscal Year",
    [ConditionOperator.InFiscalYear]: "In Fiscal Year",
    // Date operators - Fiscal Period
    [ConditionOperator.ThisFiscalPeriod]: "This Fiscal Period",
    [ConditionOperator.LastFiscalPeriod]: "Last Fiscal Period",
    [ConditionOperator.NextFiscalPeriod]: "Next Fiscal Period",
    [ConditionOperator.InFiscalPeriod]: "In Fiscal Period",
    [ConditionOperator.InOrBeforeFiscalPeriod]: "In or Before Fiscal Period",
    [ConditionOperator.InOrAfterFiscalPeriod]: "In or After Fiscal Period",
    // Date operators - Advanced
    [ConditionOperator.OlderThanXDays]: "Older Than X Days",
    [ConditionOperator.OlderThanXMonths]: "Older Than X Months",
    [ConditionOperator.OlderThanXYears]: "Older Than X Years"
};

const numberTypes = new Set<AttributeType>([
    AttributeType.Integer,
    AttributeType.BigInt,
    AttributeType.Decimal,
    AttributeType.Double,
    AttributeType.Money
]);

const nullOperators = new Set<ConditionOperator>([
    ConditionOperator.Null,
    ConditionOperator.NotNull
]);

const multiValueOperators = new Set<ConditionOperator>([
    ConditionOperator.In,
    ConditionOperator.NotIn
]);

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
                ConditionOperator.OnOrAfter,
                ConditionOperator.OnOrBefore,
                ConditionOperator.LastXDays,
                ConditionOperator.NextXDays,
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

/**
 * Renders a single query condition editor row.
 */
export const ConditionRow: React.FC<IConditionRowProps> = ({
    condition,
    attributes,
    onConditionChange,
    onRemove,
    onDuplicate,
    onMoveUp,
    onMoveDown,
    showValidation = false
}) => {
    const selectedAttribute = React.useMemo(() => {
        return attributes.find((attribute) => attribute.logicalName === condition.attributeName) ?? attributes[0];
    }, [attributes, condition.attributeName]);

    // Validate condition
    const validationResult = React.useMemo(() => {
        if (!showValidation) return null;
        return validateCondition(condition, selectedAttribute);
    }, [condition, selectedAttribute, showValidation]);

    const attributeOptions = React.useMemo<IDropdownOption[]>(() => {
        const grouped = new Map<AttributeType, IAttributeMetadata[]>();

        attributes.forEach((attribute) => {
            const currentGroup = grouped.get(attribute.attributeType) ?? [];
            currentGroup.push(attribute);
            grouped.set(attribute.attributeType, currentGroup);
        });

        const options: IDropdownOption[] = [];
        grouped.forEach((groupAttributes, attributeType) => {
            options.push({
                key: `header-${attributeType}`,
                text: attributeTypeLabels[attributeType],
                itemType: 2
            });

            groupAttributes.forEach((attribute) => {
                options.push({
                    key: attribute.logicalName,
                    text: attribute.displayName,
                    disabled: attribute.isSecured,
                    title: `${attribute.displayName} (${attribute.logicalName})`
                });
            });
        });

        return options;
    }, [attributes]);

    const operatorOptions = React.useMemo<IDropdownOption[]>(() => {
        const attributeType = selectedAttribute?.attributeType ?? AttributeType.String;
        return getSupportedOperators(attributeType).map((operator) => ({
            key: operator,
            text: operatorText[operator],
            title: operatorText[operator]
        }));
    }, [selectedAttribute]);

    const currentOperatorSupported = operatorOptions.some((option) => option.key === condition.operator);
    const effectiveOperator = currentOperatorSupported
        ? condition.operator
        : operatorOptions[0]?.key as ConditionOperator | undefined;

    React.useEffect(() => {
        if (effectiveOperator && effectiveOperator !== condition.operator) {
            onConditionChange({
                operator: effectiveOperator,
                value: "",
                values: undefined
            });
        }
    }, [condition.operator, effectiveOperator, onConditionChange]);

    const renderValueEditor = (): React.ReactNode => {
        if (!selectedAttribute || nullOperators.has(condition.operator)) {
            return (
                <Text variant="small" styles={{ root: { minWidth: 220, paddingBottom: 8 } }}>
                    No value required for this operator.
                </Text>
            );
        }

        if (selectedAttribute.attributeType === AttributeType.Boolean) {
            return (
                <Toggle
                    inlineLabel={true}
                    label="Value"
                    checked={Boolean(condition.value)}
                    onText="Yes"
                    offText="No"
                    onChange={(_event, checked) => onConditionChange({ value: Boolean(checked) })}
                />
            );
        }

        if (
            selectedAttribute.attributeType === AttributeType.Picklist ||
            selectedAttribute.attributeType === AttributeType.MultiSelectPicklist
        ) {
            const options = (selectedAttribute.options ?? []).map((option) => ({
                key: option.value,
                text: option.label
            }));

            return (
                <Dropdown
                    ariaLabel="Condition value"
                    label="Value"
                    multiSelect={multiValueOperators.has(condition.operator)}
                    selectedKey={!multiValueOperators.has(condition.operator) ? condition.value as number | undefined : undefined}
                    selectedKeys={multiValueOperators.has(condition.operator) ? (condition.values as number[] | undefined) : undefined}
                    options={options}
                    styles={{ dropdown: { minWidth: 220 } }}
                    onChange={(_event, option) => {
                        if (!option) {
                            return;
                        }

                        if (multiValueOperators.has(condition.operator)) {
                            const existingValues = new Set<string | number>((condition.values as (string | number)[] | undefined) ?? []);
                            if (option.selected) {
                                existingValues.add(option.key as string | number);
                            } else {
                                existingValues.delete(option.key as string | number);
                            }

                            const values = Array.from(existingValues);
                            onConditionChange({
                                value: values,
                                values
                            });
                            return;
                        }

                        onConditionChange({
                            value: option.key as number,
                            values: undefined
                        });
                    }}
                />
            );
        }

        if (selectedAttribute.attributeType === AttributeType.DateTime) {
            return (
                <DatePicker
                    ariaLabel="Condition value"
                    label="Value"
                    value={condition.value ? new Date(String(condition.value)) : undefined}
                    onSelectDate={(date) => onConditionChange({ value: date ? date.toISOString() : "" })}
                />
            );
        }

        const supportsNumbers = numberTypes.has(selectedAttribute.attributeType);
        
        // Use MultiValueInput for In/NotIn operators
        if (multiValueOperators.has(condition.operator)) {
            return (
                <MultiValueInput
                    label="Values"
                    values={(condition.values || []).map(String)}
                    onChange={(values) => {
                        const typedValues = supportsNumbers ? values.map(Number) : values;
                        onConditionChange({
                            value: typedValues,
                            values: typedValues
                        });
                    }}
                    valueType={supportsNumbers ? "number" : "string"}
                    maxValues={1000}
                />
            );
        }
        
        return (
            <TextField
                ariaLabel="Condition value"
                label="Value"
                type={supportsNumbers ? "number" : "text"}
                value={String(condition.value ?? "")}
                styles={{ root: { minWidth: 220 } }}
                onChange={(_event, newValue) => {
                    onConditionChange({
                        value: supportsNumbers ? (newValue === "" || newValue === undefined ? "" : Number(newValue)) : (newValue ?? ""),
                        values: undefined
                    });
                }}
            />
        );
    };

    const isDisabled = condition.enabled === false;

    return (
        <Stack tokens={{ childrenGap: 4 }}>
            {validationResult && !validationResult.isValid && (
                <MessageBar messageBarType={MessageBarType.error}>
                    {validationResult.errors.join(", ")}
                </MessageBar>
            )}
            {validationResult && validationResult.warnings.length > 0 && (
                <MessageBar messageBarType={MessageBarType.warning}>
                    {validationResult.warnings[0]}
                </MessageBar>
            )}
            
            <Stack horizontal wrap verticalAlign="end" tokens={{ childrenGap: 8 }} aria-label="Query condition row"
                styles={{ root: { opacity: isDisabled ? 0.6 : 1 } }}>
                <Dropdown
                    ariaLabel="Condition attribute"
                    label="Field"
                    selectedKey={condition.attributeName}
                    options={attributeOptions}
                    styles={{ dropdown: { minWidth: 220 } }}
                    disabled={isDisabled}
                    onChange={(_event, option) => {
                        if (option?.key && !String(option.key).startsWith("header-")) {
                            onConditionChange({
                                attributeName: String(option.key),
                                operator: ConditionOperator.Equal,
                                value: "",
                                values: undefined
                            });
                        }
                    }}
                />
                <Dropdown
                    ariaLabel="Condition operator"
                    label="Operator"
                    selectedKey={effectiveOperator}
                    options={operatorOptions}
                    styles={{ dropdown: { minWidth: 180 } }}
                    disabled={isDisabled}
                    onChange={(_event, option) => {
                        if (option?.key) {
                            onConditionChange({
                                operator: option.key as ConditionOperator,
                                value: "",
                                values: undefined
                            });
                        }
                    }}
                />
                {renderValueEditor()}
                
                {/* Action buttons */}
                <Stack horizontal tokens={{ childrenGap: 4 }} verticalAlign="end" styles={{ root: { paddingBottom: 8 } }}>
                    <TooltipHost content={isDisabled ? "Enable condition" : "Disable condition"}>
                        <IconButton
                            iconProps={{ iconName: isDisabled ? "RedEye" : "Hide" }}
                            title={isDisabled ? "Enable" : "Disable"}
                            ariaLabel={isDisabled ? "Enable condition" : "Disable condition"}
                            onClick={() => onConditionChange({ enabled: !isDisabled })}
                        />
                    </TooltipHost>
                    
                    <ConditionComment
                        comment={condition.comment}
                        onChange={(comment) => onConditionChange({ comment })}
                        disabled={isDisabled}
                    />
                    
                    {onDuplicate && (
                        <TooltipHost content="Duplicate condition (Ctrl+D)">
                            <IconButton
                                iconProps={{ iconName: "Copy" }}
                                title="Duplicate"
                                ariaLabel="Duplicate condition"
                                onClick={onDuplicate}
                                disabled={isDisabled}
                            />
                        </TooltipHost>
                    )}
                    
                    {onMoveUp && (
                        <TooltipHost content="Move up">
                            <IconButton
                                iconProps={{ iconName: "Up" }}
                                title="Move up"
                                ariaLabel="Move condition up"
                                onClick={onMoveUp}
                                disabled={isDisabled}
                            />
                        </TooltipHost>
                    )}
                    
                    {onMoveDown && (
                        <TooltipHost content="Move down">
                            <IconButton
                                iconProps={{ iconName: "Down" }}
                                title="Move down"
                                ariaLabel="Move condition down"
                                onClick={onMoveDown}
                                disabled={isDisabled}
                            />
                        </TooltipHost>
                    )}
                    
                    <DefaultButton
                        text="Remove"
                        ariaLabel="Remove condition"
                        onClick={onRemove}
                    />
                </Stack>
            </Stack>
        </Stack>
    );
};

// Made with Bob