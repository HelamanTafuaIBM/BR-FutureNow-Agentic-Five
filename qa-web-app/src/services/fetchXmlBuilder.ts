import {
    ConditionOperator,
    IOrderExpression,
    IQueryCondition,
    IQueryDefinition,
    IQueryGroup,
    LogicalOperator,
    QueryValue,
    validateQueryDefinition,
    IAggregateQuery,
    IAggregateExpression,
    IGroupBy,
    IAggregateOrderExpression,
    AggregateType
} from "../types";
import { ILinkEntity } from "../types/relationships";
import {
    isConditionOperatorSupported,
    mapConditionOperator,
    validateFetchXml as validateFetchXmlDocument,
    validateFetchXmlQuery
} from "../utils/fetchXmlValidator";
import { escapeXml, formatXml } from "../utils/xmlFormatter";

const nullOperators = new Set<ConditionOperator>([
    ConditionOperator.Null,
    ConditionOperator.NotNull
]);

const multiValueOperators = new Set<ConditionOperator>([
    ConditionOperator.In,
    ConditionOperator.NotIn
]);

/**
 * Converts a query definition into readable FetchXML.
 */
export function buildFetchXml(query: IQueryDefinition): string {
    const definitionValidation = validateQueryDefinition(query);
    const fetchXmlValidationErrors = validateFetchXmlQuery(query);

    if (!definitionValidation.isValid || fetchXmlValidationErrors.length > 0) {
        throw new Error(`Invalid query definition: ${[
            ...definitionValidation.errors,
            ...fetchXmlValidationErrors
        ].join(" ")}`);
    }

    const attributes = query.columns.map((column) => `    <attribute name="${escapeXml(column)}" />`).join("\n");
    const filter = buildFilterXml(query.filter, 2, 1);
    const orders = (query.orderBy ?? []).map((order) => buildOrderXml(order, 2)).join("\n");
    const linkEntities = (query.linkEntities ?? []).map((link) => buildLinkEntityXml(link, 2)).join("\n");
    const topAttribute = query.top !== undefined ? ` top="${query.top}"` : "";
    const distinctAttribute = ` distinct="${query.distinct === true}"`;

    const sections = [
        `<fetch version="1.0" output-format="xml-platform" mapping="logical"${distinctAttribute}${topAttribute}>`,
        `  <entity name="${escapeXml(query.entityName)}">`,
        attributes,
        filter,
        orders,
        linkEntities,
        "  </entity>",
        "</fetch>"
    ].filter((section) => section.trim().length > 0);

    const fetchXml = formatXml(sections.join("\n"));

    if (!validateFetchXml(fetchXml)) {
        throw new Error("Generated FetchXML failed validation.");
    }

    return fetchXml;
}

/**
 * Performs FetchXML validation using the XML validator helper.
 */
export function validateFetchXml(fetchXml: string): boolean {
    return validateFetchXmlDocument(fetchXml);
}

function buildFilterXml(group: IQueryGroup, indentLevel: number, depth: number): string {
    if (depth > 3) {
        throw new Error("FetchXML nesting depth cannot exceed 3 levels.");
    }

    const indent = "  ".repeat(indentLevel);
    const conditionXml = group.conditions.map((condition) => buildConditionXml(condition, indentLevel + 1));
    const groupXml = (group.groups ?? []).map((childGroup) => buildFilterXml(childGroup, indentLevel + 1, depth + 1));

    return [
        `${indent}<filter type="${group.operator === LogicalOperator.Or ? "or" : "and"}">`,
        ...conditionXml,
        ...groupXml,
        `${indent}</filter>`
    ].join("\n");
}

function buildConditionXml(condition: IQueryCondition, indentLevel: number): string {
    const indent = "  ".repeat(indentLevel);

    if (!isConditionOperatorSupported(condition.operator)) {
        throw new Error(`Unsupported operator: ${condition.operator}`);
    }

    const operator = mapConditionOperator(condition.operator);

    if (!operator) {
        throw new Error(`No FetchXML operator mapping for ${condition.operator}`);
    }

    if (nullOperators.has(condition.operator)) {
        return `${indent}<condition attribute="${escapeXml(condition.attributeName)}" operator="${operator}" />`;
    }

    if (multiValueOperators.has(condition.operator)) {
        const sourceValues = condition.values ?? (Array.isArray(condition.value) ? condition.value : []);

        if (sourceValues.length === 0) {
            throw new Error(`Operator ${condition.operator} requires one or more values.`);
        }

        const values = sourceValues.map((value) => `${indent}  <value>${formatValue(value, condition.operator)}</value>`);

        return [
            `${indent}<condition attribute="${escapeXml(condition.attributeName)}" operator="${operator}">`,
            ...values,
            `${indent}</condition>`
        ].join("\n");
    }

    if (condition.value === null || condition.value === undefined || condition.value === "") {
        throw new Error(`Operator ${condition.operator} requires a value for ${condition.attributeName}.`);
    }

    return `${indent}<condition attribute="${escapeXml(condition.attributeName)}" operator="${operator}" value="${formatValue(
        condition.value,
        condition.operator
    )}" />`;
}


/**
 * Builds FetchXML for a link-entity (related entity join).
 * Supports nested link-entities up to the maximum depth.
 */
function buildLinkEntityXml(linkEntity: ILinkEntity, indentLevel: number): string {
    const indent = "  ".repeat(indentLevel);
    const linkType = linkEntity.linkType === "outer" ? "outer" : "inner";
    
    // Build attributes for the link-entity
    const attributes = linkEntity.attributes.length > 0
        ? linkEntity.attributes.map((attr) => `${indent}  <attribute name="${escapeXml(attr)}" />`).join("\n")
        : "";
    
    // Build filter if present
    const filter = linkEntity.filter
        ? buildFilterXml(linkEntity.filter, indentLevel + 1, 1)
        : "";
    
    // Build nested link-entities recursively
    const nestedLinks = (linkEntity.linkEntities ?? [])
        .map((nested) => buildLinkEntityXml(nested, indentLevel + 1))
        .join("\n");
    
    // Build the link-entity element
    const parts = [
        `${indent}<link-entity name="${escapeXml(linkEntity.name)}" from="${escapeXml(linkEntity.from)}" to="${escapeXml(linkEntity.to)}" link-type="${linkType}" alias="${escapeXml(linkEntity.alias)}">`,
        attributes,
        filter,
        nestedLinks,
        `${indent}</link-entity>`
    ].filter((part) => part.trim().length > 0);
    
    return parts.join("\n");
}
function buildOrderXml(order: IOrderExpression, indentLevel: number): string {
    const indent = "  ".repeat(indentLevel);
    return `${indent}<order attribute="${escapeXml(order.attributeName)}" descending="${order.direction === "desc"}" />`;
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

/**
 * Builds FetchXML for an aggregate query.
 */
export function buildAggregateFetchXml(query: IAggregateQuery): string {
    if (query.aggregates.length === 0 && query.groupBy.length === 0) {
        throw new Error("Aggregate query must contain at least one aggregate or group-by expression.");
    }

    const topAttribute = query.top !== undefined ? ` top="${query.top}"` : "";
    const aggregateAttribute = ' aggregate="true"';

    // Build aggregate attributes
    const aggregateAttrs = query.aggregates.map((agg) => buildAggregateAttributeXml(agg, 2)).join("\n");

    // Build group-by attributes
    const groupByAttrs = query.groupBy.map((group) => buildGroupByAttributeXml(group, 2)).join("\n");

    // Build filter if present
    const filter = query.filter ? buildFilterXml(query.filter, 2, 1) : "";

    // Build order expressions (using aliases)
    const orders = (query.orderBy ?? []).map((order) => buildAggregateOrderXml(order, 2)).join("\n");

    // Build link-entities if present
    const linkEntities = (query.linkEntities ?? []).map((link) => buildLinkEntityXml(link, 2)).join("\n");

    const sections = [
        `<fetch version="1.0" output-format="xml-platform" mapping="logical"${aggregateAttribute}${topAttribute}>`,
        `  <entity name="${escapeXml(query.entityName)}">`,
        groupByAttrs,
        aggregateAttrs,
        filter,
        orders,
        linkEntities,
        "  </entity>",
        "</fetch>"
    ].filter((section) => section.trim().length > 0);

    const fetchXml = formatXml(sections.join("\n"));

    if (!validateFetchXml(fetchXml)) {
        throw new Error("Generated aggregate FetchXML failed validation.");
    }

    return fetchXml;
}

/**
 * Builds an aggregate attribute element.
 */
function buildAggregateAttributeXml(aggregate: IAggregateExpression, indentLevel: number): string {
    const indent = "  ".repeat(indentLevel);
    const distinctAttr = aggregate.distinct ? ' distinct="true"' : "";
    
    // Count aggregate doesn't need an attribute name
    if (aggregate.aggregateType === AggregateType.Count) {
        return `${indent}<attribute aggregate="${aggregate.aggregateType}" alias="${escapeXml(aggregate.alias)}"${distinctAttr} />`;
    }

    return `${indent}<attribute name="${escapeXml(aggregate.attribute)}" aggregate="${aggregate.aggregateType}" alias="${escapeXml(aggregate.alias)}"${distinctAttr} />`;
}

/**
 * Builds a group-by attribute element.
 */
function buildGroupByAttributeXml(groupBy: IGroupBy, indentLevel: number): string {
    const indent = "  ".repeat(indentLevel);
    const dateGroupingAttr = groupBy.dateGrouping ? ` dategrouping="${groupBy.dateGrouping}"` : "";
    
    return `${indent}<attribute name="${escapeXml(groupBy.attribute)}" groupby="true" alias="${escapeXml(groupBy.alias)}"${dateGroupingAttr} />`;
}

/**
 * Builds an order element for aggregate queries (uses alias instead of attribute).
 */
function buildAggregateOrderXml(order: IAggregateOrderExpression, indentLevel: number): string {
    const indent = "  ".repeat(indentLevel);
    return `${indent}<order alias="${escapeXml(order.alias)}" descending="${order.direction === "desc"}" />`;
}

// Made with Bob
