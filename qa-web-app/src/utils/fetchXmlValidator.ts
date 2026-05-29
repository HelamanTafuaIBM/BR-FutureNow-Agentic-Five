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
    // Date operators - Absolute
    "on",
    "between",
    "on-or-after",
    "on-or-before",
    // Date operators - Relative
    "last-x-hours",
    "next-x-hours",
    "last-x-days",
    "next-x-days",
    "last-x-weeks",
    "next-x-weeks",
    "last-x-months",
    "next-x-months",
    "last-x-years",
    "next-x-years",
    // Date operators - Period
    "today",
    "yesterday",
    "tomorrow",
    "this-week",
    "last-week",
    "next-week",
    "this-month",
    "last-month",
    "next-month",
    "this-year",
    "last-year",
    "next-year",
    // Date operators - Fiscal
    "this-fiscal-year",
    "last-fiscal-year",
    "next-fiscal-year",
    "in-fiscal-year",
    "this-fiscal-period",
    "last-fiscal-period",
    "next-fiscal-period",
    "in-fiscal-period",
    "in-or-before-fiscal-period",
    "in-or-after-fiscal-period",
    // Date operators - Advanced
    "olderthan-x-days",
    "olderthan-x-months",
    "olderthan-x-years"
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
        // Date operators - Absolute
        case ConditionOperator.On:
            return "on";
        case ConditionOperator.Before:
            return "lt";
        case ConditionOperator.After:
            return "gt";
        case ConditionOperator.Between:
            return "between";
        case ConditionOperator.OnOrAfter:
            return "on-or-after";
        case ConditionOperator.OnOrBefore:
            return "on-or-before";
        // Date operators - Relative Hours
        case ConditionOperator.LastXHours:
            return "last-x-hours";
        case ConditionOperator.NextXHours:
            return "next-x-hours";
        // Date operators - Relative Days
        case ConditionOperator.LastXDays:
            return "last-x-days";
        case ConditionOperator.NextXDays:
            return "next-x-days";
        // Date operators - Relative Weeks
        case ConditionOperator.LastXWeeks:
            return "last-x-weeks";
        case ConditionOperator.NextXWeeks:
            return "next-x-weeks";
        // Date operators - Relative Months
        case ConditionOperator.LastXMonths:
            return "last-x-months";
        case ConditionOperator.NextXMonths:
            return "next-x-months";
        // Date operators - Relative Years
        case ConditionOperator.LastXYears:
            return "last-x-years";
        case ConditionOperator.NextXYears:
            return "next-x-years";
        // Date operators - Period Day
        case ConditionOperator.Today:
            return "today";
        case ConditionOperator.Yesterday:
            return "yesterday";
        case ConditionOperator.Tomorrow:
            return "tomorrow";
        // Date operators - Period Week
        case ConditionOperator.ThisWeek:
            return "this-week";
        case ConditionOperator.LastWeek:
            return "last-week";
        case ConditionOperator.NextWeek:
            return "next-week";
        // Date operators - Period Month
        case ConditionOperator.ThisMonth:
            return "this-month";
        case ConditionOperator.LastMonth:
            return "last-month";
        case ConditionOperator.NextMonth:
            return "next-month";
        // Date operators - Period Year
        case ConditionOperator.ThisYear:
            return "this-year";
        case ConditionOperator.LastYear:
            return "last-year";
        case ConditionOperator.NextYear:
            return "next-year";
        // Date operators - Fiscal Year
        case ConditionOperator.ThisFiscalYear:
            return "this-fiscal-year";
        case ConditionOperator.LastFiscalYear:
            return "last-fiscal-year";
        case ConditionOperator.NextFiscalYear:
            return "next-fiscal-year";
        case ConditionOperator.InFiscalYear:
            return "in-fiscal-year";
        // Date operators - Fiscal Period
        case ConditionOperator.ThisFiscalPeriod:
            return "this-fiscal-period";
        case ConditionOperator.LastFiscalPeriod:
            return "last-fiscal-period";
        case ConditionOperator.NextFiscalPeriod:
            return "next-fiscal-period";
        case ConditionOperator.InFiscalPeriod:
            return "in-fiscal-period";
        case ConditionOperator.InOrBeforeFiscalPeriod:
            return "in-or-before-fiscal-period";
        case ConditionOperator.InOrAfterFiscalPeriod:
            return "in-or-after-fiscal-period";
        // Date operators - Advanced
        case ConditionOperator.OlderThanXDays:
            return "olderthan-x-days";
        case ConditionOperator.OlderThanXMonths:
            return "olderthan-x-months";
        case ConditionOperator.OlderThanXYears:
            return "olderthan-x-years";
        default:
            return null;
    }
}

// Made with Bob