import {
    AttributeType,
    ConditionOperator,
    IAttributeMetadata,
    IEntityMetadata,
    IQueryCondition,
    IQueryDefinition,
    IQueryGroup,
    IValidationResult
} from "../types";

const nullOperators = new Set<ConditionOperator>([
    ConditionOperator.Null,
    ConditionOperator.NotNull
]);

const multiValueOperators = new Set<ConditionOperator>([
    ConditionOperator.In,
    ConditionOperator.NotIn
]);

function flattenGroups(group: IQueryGroup, visitedIds: Set<string>, conditions: IQueryCondition[]): string[] {
    const errors: string[] = [];

    if (visitedIds.has(group.id)) {
        errors.push(`Circular group reference detected for group "${group.id}".`);
        return errors;
    }

    visitedIds.add(group.id);
    conditions.push(...group.conditions);

    (group.groups ?? []).forEach((childGroup) => {
        errors.push(...flattenGroups(childGroup, new Set(visitedIds), conditions));
    });

    return errors;
}

function getAttributeMap(entity: IEntityMetadata): Map<string, IAttributeMetadata> {
    return new Map(entity.attributes.map((attribute) => [attribute.logicalName, attribute]));
}

function hasValue(condition: IQueryCondition): boolean {
    if (nullOperators.has(condition.operator)) {
        return true;
    }

    if (multiValueOperators.has(condition.operator)) {
        return Array.isArray(condition.values)
            ? condition.values.length > 0 && condition.values.every((value) => value !== null && value !== "")
            : Array.isArray(condition.value) && condition.value.length > 0;
    }

    return condition.value !== null && condition.value !== undefined && condition.value !== "";
}

function validateConditionValue(condition: IQueryCondition, attribute: IAttributeMetadata): string[] {
    const errors: string[] = [];

    if (!hasValue(condition)) {
        errors.push(`Condition "${condition.attributeName}" requires a value.`);
        return errors;
    }

    if (nullOperators.has(condition.operator)) {
        return errors;
    }

    if (
        attribute.requiredLevel !== undefined &&
        (condition.operator === ConditionOperator.Null || condition.operator === ConditionOperator.NotNull)
    ) {
        return errors;
    }

    const rawValue = condition.value;

    switch (attribute.attributeType) {
        case AttributeType.Integer:
        case AttributeType.BigInt:
        case AttributeType.Decimal:
        case AttributeType.Double:
        case AttributeType.Money: {
            const numericValues = Array.isArray(rawValue) ? rawValue : [rawValue];
            numericValues.forEach((value) => {
                if (value === null || value === "") {
                    return;
                }

                if (Number.isNaN(Number(value))) {
                    errors.push(`Condition "${condition.attributeName}" requires a numeric value.`);
                }
            });
            break;
        }
        case AttributeType.DateTime: {
            const dateValue = rawValue instanceof Date ? rawValue : new Date(String(rawValue));
            if (Number.isNaN(dateValue.getTime())) {
                errors.push(`Condition "${condition.attributeName}" requires a valid date.`);
            }
            break;
        }
        default:
            break;
    }

    return errors;
}

export function validateQueryDefinitionAgainstEntity(
    query: IQueryDefinition,
    entity: IEntityMetadata
): IValidationResult<IQueryDefinition> {
    const errors: string[] = [];
    const allConditions: IQueryCondition[] = [];
    const attributeMap = getAttributeMap(entity);

    if (!query.filter) {
        errors.push("Query filter is required.");
    } else {
        errors.push(...flattenGroups(query.filter, new Set<string>(), allConditions));
    }

    if (allConditions.length === 0) {
        errors.push("At least one condition is required.");
    }

    allConditions.forEach((condition) => {
        const attribute = attributeMap.get(condition.attributeName);

        if (!attribute) {
            errors.push(`Unknown attribute "${condition.attributeName}" in query.`);
            return;
        }

        errors.push(...validateConditionValue(condition, attribute));
    });

    return {
        isValid: errors.length === 0,
        value: errors.length === 0 ? query : undefined,
        errors
    };
}

// Made with Bob
