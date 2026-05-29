import {
    AttributeType,
    ConditionOperator,
    IAttributeMetadata,
    IEntityMetadata,
    IQueryCondition,
    IQueryDefinition,
    IQueryGroup,
    IValidationResult,
    LogicalOperator,
    QueryValue
} from "./types";

const nullOperators = new Set<ConditionOperator>([
    ConditionOperator.Null,
    ConditionOperator.NotNull
]);

const multiValueOperators = new Set<ConditionOperator>([
    ConditionOperator.In,
    ConditionOperator.NotIn
]);

export function createId(prefix: string): string {
    return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createCondition(entity: IEntityMetadata): IQueryCondition {
    return {
        id: createId("condition"),
        entityName: entity.logicalName,
        attributeName: entity.attributes[0]?.logicalName ?? entity.primaryNameAttribute,
        operator: ConditionOperator.Equal,
        value: "Sample Value"
    };
}

export function updateGroup(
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

export function removeGroupById(group: IQueryGroup, targetGroupId: string): IQueryGroup {
    return {
        ...group,
        groups: (group.groups ?? [])
            .filter((childGroup) => childGroup.id !== targetGroupId)
            .map((childGroup) => removeGroupById(childGroup, targetGroupId))
    };
}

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

function escapeXml(value: string): string {
    return value;
}

export function formatXml(xml: string): string {
    const normalized = xml.replace(/>\s*</g, ">\n<").trim();
    const lines = normalized.split("\n");
    let indentLevel = 0;

    return lines
        .map((rawLine) => {
            const line = rawLine.trim();

            if (line.startsWith("</")) {
                indentLevel = Math.max(indentLevel - 1, 0);
            }

            const formattedLine = `${"  ".repeat(indentLevel)}${line}`;

            if (!line.startsWith("</") && !line.endsWith("/>") && !line.includes("</")) {
                indentLevel += 1;
            }

            return formattedLine;
        })
        .join("\n");
}

function formatValue(value: QueryValue, operator?: ConditionOperator): string {
    if (value === null || value === undefined) {
        return "";
    }

    if (value instanceof Date) {
        return escapeXml(value.toISOString());
    }

    if (Array.isArray(value)) {
        return escapeXml(value.map((item) => formatValue(item, operator)).join(","));
    }

    if (typeof value === "boolean") {
        return value ? "1" : "0";
    }

    if (typeof value === "number") {
        return String(value);
    }

    if (typeof value === "object") {
        return escapeXml(JSON.stringify(value));
    }

    const stringValue = applyOperatorFormatting(String(value), operator);
    return escapeXml(stringValue);
}

function applyOperatorFormatting(value: string, operator?: ConditionOperator): string {
    switch (operator) {
        case ConditionOperator.Contains:
        case ConditionOperator.DoesNotContain:
            return `%${value}%`;
        case ConditionOperator.BeginsWith:
            return `${value}%`;
        case ConditionOperator.EndsWith:
            return `%${value}`;
        default:
            return value;
    }
}

function mapConditionOperator(operator: ConditionOperator): string {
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
        case ConditionOperator.LastXHours:
            return "last-x-hours";
        case ConditionOperator.NextXHours:
            return "next-x-hours";
        case ConditionOperator.LastXDays:
            return "last-x-days";
        case ConditionOperator.NextXDays:
            return "next-x-days";
        case ConditionOperator.LastXWeeks:
            return "last-x-weeks";
        case ConditionOperator.NextXWeeks:
            return "next-x-weeks";
        case ConditionOperator.LastXMonths:
            return "last-x-months";
        case ConditionOperator.NextXMonths:
            return "next-x-months";
        case ConditionOperator.LastXYears:
            return "last-x-years";
        case ConditionOperator.NextXYears:
            return "next-x-years";
        case ConditionOperator.Today:
            return "today";
        case ConditionOperator.Yesterday:
            return "yesterday";
        case ConditionOperator.Tomorrow:
            return "tomorrow";
        case ConditionOperator.ThisWeek:
            return "this-week";
        case ConditionOperator.LastWeek:
            return "last-week";
        case ConditionOperator.NextWeek:
            return "next-week";
        case ConditionOperator.ThisMonth:
            return "this-month";
        case ConditionOperator.LastMonth:
            return "last-month";
        case ConditionOperator.NextMonth:
            return "next-month";
        case ConditionOperator.ThisYear:
            return "this-year";
        case ConditionOperator.LastYear:
            return "last-year";
        case ConditionOperator.NextYear:
            return "next-year";
        case ConditionOperator.ThisFiscalYear:
            return "this-fiscal-year";
        case ConditionOperator.LastFiscalYear:
            return "last-fiscal-year";
        case ConditionOperator.NextFiscalYear:
            return "next-fiscal-year";
        case ConditionOperator.InFiscalYear:
            return "in-fiscal-year";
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
        case ConditionOperator.OlderThanXDays:
            return "olderthan-x-days";
        case ConditionOperator.OlderThanXMonths:
            return "olderthan-x-months";
        case ConditionOperator.OlderThanXYears:
            return "olderthan-x-years";
        default:
            return "eq";
    }
}

function buildConditionXml(condition: IQueryCondition, indentLevel: number): string {
    const indent = "  ".repeat(indentLevel);
    const operator = mapConditionOperator(condition.operator);

    if (nullOperators.has(condition.operator)) {
        return `${indent}<condition attribute="${escapeXml(condition.attributeName)}" operator="${operator}" />`;
    }

    if (multiValueOperators.has(condition.operator)) {
        const sourceValues = condition.values ?? (Array.isArray(condition.value) ? condition.value : []);
        const values = sourceValues.map((value) => `${indent}  <value>${formatValue(value, condition.operator)}</value>`);

        return [
            `${indent}<condition attribute="${escapeXml(condition.attributeName)}" operator="${operator}">`,
            ...values,
            `${indent}</condition>`
        ].join("\n");
    }

    return `${indent}<condition attribute="${escapeXml(condition.attributeName)}" operator="${operator}" value="${formatValue(condition.value ?? "", condition.operator)}" />`;
}

function buildFilterXml(group: IQueryGroup, indentLevel: number): string {
    const indent = "  ".repeat(indentLevel);
    const conditionXml = group.conditions.map((condition) => buildConditionXml(condition, indentLevel + 1));
    const groupXml = (group.groups ?? []).map((childGroup) => buildFilterXml(childGroup, indentLevel + 1));

    return [
        `${indent}<filter type="${group.operator === LogicalOperator.Or ? "or" : "and"}">`,
        ...conditionXml,
        ...groupXml,
        `${indent}</filter>`
    ].join("\n");
}

export function buildFetchXml(query: IQueryDefinition): string {
    const attributes = query.columns.map((column) => `    <attribute name="${escapeXml(column)}" />`).join("\n");
    const filter = buildFilterXml(query.filter, 2);
    const orders = (query.orderBy ?? [])
        .map((order) => `    <order attribute="${escapeXml(order.attributeName)}" descending="${order.direction === "desc"}" />`)
        .join("\n");
    const topAttribute = query.top !== undefined ? ` top="${query.top}"` : "";
    const distinctAttribute = ` distinct="${query.distinct === true}"`;

    return [
        `<fetch version="1.0" output-format="xml-platform" mapping="logical"${distinctAttribute}${topAttribute}>`,
        `  <entity name="${escapeXml(query.entityName)}">`,
        attributes,
        filter,
        orders,
        "  </entity>",
        "</fetch>"
    ].filter((section) => section.trim().length > 0).join("\n");
}

export function formatDisplayValue(value: unknown, attribute: IAttributeMetadata): string {
    if (value === null || value === undefined) {
        return "";
    }

    switch (attribute.attributeType) {
        case AttributeType.Integer:
        case AttributeType.BigInt:
            return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Number(value));
        case AttributeType.Decimal:
        case AttributeType.Double:
            return new Intl.NumberFormat("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(Number(value));
        case AttributeType.Money:
            return new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(Number(value));
        case AttributeType.DateTime: {
            const date = typeof value === "string" ? new Date(value) : value instanceof Date ? value : null;
            return date && !Number.isNaN(date.getTime())
                ? new Intl.DateTimeFormat("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                }).format(date)
                : String(value);
        }
        case AttributeType.Boolean:
            return typeof value === "number" ? (value === 1 ? "Yes" : "No") : (value ? "Yes" : "No");
        case AttributeType.Picklist: {
            const option = attribute.options?.find((item) => item.value === Number(value));
            return option?.label ?? String(value);
        }
        case AttributeType.MultiSelectPicklist: {
            const values = Array.isArray(value) ? value : [value];
            return values.map((item) => {
                const option = attribute.options?.find((candidate) => candidate.value === Number(item));
                return option?.label ?? String(item);
            }).join(", ");
        }
        case AttributeType.Lookup:
        case AttributeType.Customer:
        case AttributeType.Owner:
            if (typeof value === "object" && value !== null) {
                const record = value as Record<string, unknown>;
                return String(record.name ?? record.Name ?? record.id ?? value);
            }
            return String(value);
        case AttributeType.Uniqueidentifier:
            return String(value).replace(/[{}]/g, "").toLowerCase();
        default:
            return String(value);
    }
}

// Made with Bob
