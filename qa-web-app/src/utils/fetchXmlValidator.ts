import { ConditionOperator, IQueryDefinition, IQueryGroup } from "../types";
import { validateXml } from "./xmlFormatter";

const supportedOperators = new Set<string>([
    "eq",
    "ne",
    "like",
    "not-like",
    "begins-with",
    "ends-with",
    "gt",
    "ge",
    "lt",
    "le",
    "in",
    "not-in",
    "null",
    "not-null",
    "on",
    "on-or-after",
    "on-or-before",
    "last-x-days",
    "next-x-days"
]);

function countGroupDepth(group: IQueryGroup, depth = 1): number {
    const childDepths = (group.groups ?? []).map((childGroup) => countGroupDepth(childGroup, depth + 1));
    return childDepths.length > 0 ? Math.max(depth, ...childDepths) : depth;
}

export function validateFetchXml(xml: string): boolean {
    if (!validateXml(xml)) {
        return false;
    }

    return (
        xml.includes("<fetch") &&
        xml.includes("<entity") &&
        xml.includes("</entity>") &&
        xml.includes("</fetch>")
    );
}

export function validateFetchXmlQuery(query: IQueryDefinition): string[] {
    const errors: string[] = [];
    const duplicateColumns = query.columns.filter((column, index) => query.columns.indexOf(column) !== index);

    if (!query.entityName) {
        errors.push("FetchXML query must specify an entity name.");
    }

    if (duplicateColumns.length > 0) {
        errors.push(`Duplicate columns are not allowed: ${duplicateColumns.join(", ")}.`);
    }

    if (!/^[a-zA-Z_][\w]*$/.test(query.entityName)) {
        errors.push(`Invalid entity logical name "${query.entityName}".`);
    }

    if (countGroupDepth(query.filter) > 3) {
        errors.push("Nested filter depth cannot exceed 3 levels.");
    }

    const allGroups = [query.filter];
    while (allGroups.length > 0) {
        const group = allGroups.pop() as IQueryGroup;
        (group.groups ?? []).forEach((childGroup) => allGroups.push(childGroup));

        group.conditions.forEach((condition) => {
            if (!condition.attributeName || !/^[a-zA-Z_][\w]*$/.test(condition.attributeName)) {
                errors.push(`Invalid attribute logical name "${condition.attributeName}".`);
            }

            if (!isConditionOperatorSupported(condition.operator)) {
                errors.push(`Unsupported FetchXML operator mapping for "${condition.operator}".`);
            }
        });
    }

    return errors;
}

export function isConditionOperatorSupported(operator: ConditionOperator): boolean {
    const mappedOperator = mapConditionOperator(operator);
    return mappedOperator !== null && supportedOperators.has(mappedOperator);
}

export function mapConditionOperator(operator: ConditionOperator): string | null {
    switch (operator) {
        case ConditionOperator.Equal:
            return "eq";
        case ConditionOperator.NotEqual:
            return "ne";
        case ConditionOperator.Contains:
            return "like";
        case ConditionOperator.DoesNotContain:
            return "not-like";
        case ConditionOperator.BeginsWith:
            return "begins-with";
        case ConditionOperator.EndsWith:
            return "ends-with";
        case ConditionOperator.GreaterThan:
            return "gt";
        case ConditionOperator.GreaterEqual:
            return "ge";
        case ConditionOperator.LessThan:
            return "lt";
        case ConditionOperator.LessEqual:
            return "le";
        case ConditionOperator.In:
            return "in";
        case ConditionOperator.NotIn:
            return "not-in";
        case ConditionOperator.Null:
            return "null";
        case ConditionOperator.NotNull:
            return "not-null";
        case ConditionOperator.On:
            return "on";
        case ConditionOperator.OnOrAfter:
            return "on-or-after";
        case ConditionOperator.OnOrBefore:
            return "on-or-before";
        case ConditionOperator.LastXDays:
            return "last-x-days";
        case ConditionOperator.NextXDays:
            return "next-x-days";
        default:
            return null;
    }
}

// Made with Bob