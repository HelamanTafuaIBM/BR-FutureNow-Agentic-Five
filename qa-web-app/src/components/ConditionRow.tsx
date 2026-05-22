import * as React from "react";
import {
    DatePicker,
    DefaultButton,
    Dropdown,
    IDropdownOption,
    Stack,
    Text,
    TextField,
    Toggle
} from "@fluentui/react";

import {
    AttributeType,
    ConditionOperator,
    IAttributeMetadata,
    IQueryCondition
} from "../types";

export interface IConditionRowProps {
    condition: IQueryCondition;
    attributes: IAttributeMetadata[];
    onConditionChange: (updates: Partial<IQueryCondition>) => void;
    onRemove: () => void;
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
    [ConditionOperator.On]: "On",
    [ConditionOperator.OnOrAfter]: "On or After",
    [ConditionOperator.OnOrBefore]: "On or Before",
    [ConditionOperator.LastXDays]: "Last X Days",
    [ConditionOperator.NextXDays]: "Next X Days"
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
    onRemove
}) => {
    const selectedAttribute = React.useMemo(() => {
        return attributes.find((attribute) => attribute.logicalName === condition.attributeName) ?? attributes[0];
    }, [attributes, condition.attributeName]);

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
        return (
            <TextField
                ariaLabel="Condition value"
                label="Value"
                type={supportsNumbers ? "number" : "text"}
                value={Array.isArray(condition.value) ? condition.value.join(", ") : String(condition.value ?? "")}
                styles={{ root: { minWidth: 220 } }}
                onChange={(_event, newValue) => {
                    if (multiValueOperators.has(condition.operator)) {
                        const values = (newValue ?? "")
                            .split(",")
                            .map((value) => value.trim())
                            .filter((value) => value.length > 0);

                        onConditionChange({
                            value: values,
                            values
                        });
                        return;
                    }

                    onConditionChange({
                        value: supportsNumbers ? (newValue === "" || newValue === undefined ? "" : Number(newValue)) : (newValue ?? ""),
                        values: undefined
                    });
                }}
            />
        );
    };

    return (
        <Stack horizontal wrap verticalAlign="end" tokens={{ childrenGap: 8 }} aria-label="Query condition row">
            <Dropdown
                ariaLabel="Condition attribute"
                label="Field"
                selectedKey={condition.attributeName}
                options={attributeOptions}
                styles={{ dropdown: { minWidth: 220 } }}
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
            <DefaultButton
                text="Remove"
                ariaLabel="Remove condition"
                onClick={onRemove}
            />
        </Stack>
    );
};

// Made with Bob