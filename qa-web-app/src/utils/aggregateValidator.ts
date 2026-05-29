import {
    IAggregateQuery,
    IAggregateExpression,
    IGroupBy,
    IAggregateValidationResult,
    AggregateType,
    isNumericAggregate,
    requiresAttribute,
    AttributeType,
    IEntityMetadata
} from "../types";

/**
 * Validates an aggregate query definition.
 */
export function validateAggregateQuery(
    query: IAggregateQuery,
    entityMetadata?: IEntityMetadata
): IAggregateValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Must have at least one aggregate or group-by
    if (query.aggregates.length === 0 && query.groupBy.length === 0) {
        errors.push("Aggregate query must contain at least one aggregate expression or group-by clause.");
    }

    // Validate entity name
    if (!query.entityName || query.entityName.trim().length === 0) {
        errors.push("Entity name is required.");
    }

    // Validate each aggregate expression
    query.aggregates.forEach((aggregate, index) => {
        const aggregateErrors = validateAggregateExpression(aggregate, entityMetadata);
        aggregateErrors.forEach((error) => errors.push(`Aggregate ${index + 1}: ${error}`));
    });

    // Validate each group-by clause
    query.groupBy.forEach((groupBy, index) => {
        const groupByErrors = validateGroupBy(groupBy, entityMetadata);
        groupByErrors.forEach((error) => errors.push(`Group-by ${index + 1}: ${error}`));
    });

    // Check for duplicate aliases
    const allAliases = [
        ...query.aggregates.map((a) => a.alias),
        ...query.groupBy.map((g) => g.alias)
    ];
    const duplicateAliases = allAliases.filter((alias, index) => allAliases.indexOf(alias) !== index);
    if (duplicateAliases.length > 0) {
        errors.push(`Duplicate aliases found: ${duplicateAliases.join(", ")}`);
    }

    // Validate order-by references
    if (query.orderBy) {
        query.orderBy.forEach((order, index) => {
            if (!allAliases.includes(order.alias)) {
                errors.push(`Order-by ${index + 1}: Alias "${order.alias}" not found in aggregates or group-by clauses.`);
            }
        });
    }

    // Performance warnings
    if (query.groupBy.length === 0 && query.aggregates.length > 0) {
        warnings.push("Aggregating without group-by will return a single row with overall totals.");
    }

    if (query.groupBy.length > 3) {
        warnings.push("Grouping by more than 3 attributes may impact performance.");
    }

    if (!query.filter || (query.filter.conditions.length === 0 && (!query.filter.groups || query.filter.groups.length === 0))) {
        warnings.push("Consider adding filters to improve aggregate query performance.");
    }

    return {
        isValid: errors.length === 0,
        errors,
        warnings
    };
}

/**
 * Validates a single aggregate expression.
 */
export function validateAggregateExpression(
    aggregate: IAggregateExpression,
    entityMetadata?: IEntityMetadata
): string[] {
    const errors: string[] = [];

    // Validate alias
    if (!aggregate.alias || aggregate.alias.trim().length === 0) {
        errors.push("Alias is required.");
    } else if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(aggregate.alias)) {
        errors.push("Alias must start with a letter or underscore and contain only alphanumeric characters and underscores.");
    }

    // Validate attribute requirement
    if (requiresAttribute(aggregate.aggregateType)) {
        if (!aggregate.attribute || aggregate.attribute.trim().length === 0) {
            errors.push(`Aggregate type "${aggregate.aggregateType}" requires an attribute.`);
        }
    }

    // Validate attribute type compatibility if metadata is available
    if (entityMetadata && aggregate.attribute) {
        const attributeMetadata = entityMetadata.attributes.find(
            (attr) => attr.logicalName === aggregate.attribute
        );

        if (!attributeMetadata) {
            errors.push(`Attribute "${aggregate.attribute}" not found in entity "${entityMetadata.logicalName}".`);
        } else {
            const attributeErrors = validateAggregateAttributeType(aggregate.aggregateType, attributeMetadata.attributeType);
            errors.push(...attributeErrors);
        }
    }

    // Validate distinct usage
    if (aggregate.distinct && aggregate.aggregateType === AggregateType.Count) {
        errors.push("DISTINCT is not applicable to Count aggregate (use CountColumn instead).");
    }

    return errors;
}

/**
 * Validates a group-by clause.
 */
export function validateGroupBy(
    groupBy: IGroupBy,
    entityMetadata?: IEntityMetadata
): string[] {
    const errors: string[] = [];

    // Validate attribute
    if (!groupBy.attribute || groupBy.attribute.trim().length === 0) {
        errors.push("Attribute is required for group-by.");
    }

    // Validate alias
    if (!groupBy.alias || groupBy.alias.trim().length === 0) {
        errors.push("Alias is required.");
    } else if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(groupBy.alias)) {
        errors.push("Alias must start with a letter or underscore and contain only alphanumeric characters and underscores.");
    }

    // Validate date grouping usage
    if (groupBy.dateGrouping && entityMetadata && groupBy.attribute) {
        const attributeMetadata = entityMetadata.attributes.find(
            (attr) => attr.logicalName === groupBy.attribute
        );

        if (!attributeMetadata) {
            errors.push(`Attribute "${groupBy.attribute}" not found in entity "${entityMetadata.logicalName}".`);
        } else if (attributeMetadata.attributeType !== AttributeType.DateTime) {
            errors.push(`Date grouping can only be applied to DateTime attributes. "${groupBy.attribute}" is ${attributeMetadata.attributeType}.`);
        }
    }

    return errors;
}

/**
 * Validates that an aggregate type is compatible with an attribute type.
 */
function validateAggregateAttributeType(
    aggregateType: AggregateType,
    attributeType: AttributeType
): string[] {
    const errors: string[] = [];

    const numericTypes = new Set([
        AttributeType.Integer,
        AttributeType.BigInt,
        AttributeType.Decimal,
        AttributeType.Double,
        AttributeType.Money
    ]);

    const comparableTypes = new Set([
        AttributeType.Integer,
        AttributeType.BigInt,
        AttributeType.Decimal,
        AttributeType.Double,
        AttributeType.Money,
        AttributeType.DateTime,
        AttributeType.String
    ]);

    if (isNumericAggregate(aggregateType) && !numericTypes.has(attributeType)) {
        errors.push(`${aggregateType} can only be applied to numeric attributes. Attribute type is ${attributeType}.`);
    }

    if ((aggregateType === AggregateType.Min || aggregateType === AggregateType.Max) && !comparableTypes.has(attributeType)) {
        errors.push(`${aggregateType} can only be applied to comparable types (numeric, datetime, string). Attribute type is ${attributeType}.`);
    }

    return errors;
}

/**
 * Checks if an aggregate query is likely to be expensive.
 */
export function isExpensiveAggregateQuery(query: IAggregateQuery): boolean {
    // No filters and multiple group-by
    const hasNoFilters = !query.filter || 
        (query.filter.conditions.length === 0 && (!query.filter.groups || query.filter.groups.length === 0));
    
    if (hasNoFilters && query.groupBy.length > 2) {
        return true;
    }

    // Many aggregates
    if (query.aggregates.length > 5) {
        return true;
    }

    // Complex link-entities with aggregates
    if (query.linkEntities && query.linkEntities.length > 2) {
        return true;
    }

    return false;
}

/**
 * Suggests optimizations for an aggregate query.
 */
export function suggestAggregateOptimizations(query: IAggregateQuery): string[] {
    const suggestions: string[] = [];

    const hasNoFilters = !query.filter || 
        (query.filter.conditions.length === 0 && (!query.filter.groups || query.filter.groups.length === 0));

    if (hasNoFilters) {
        suggestions.push("Add filters to reduce the dataset before aggregating.");
    }

    if (query.groupBy.length > 3) {
        suggestions.push("Consider reducing the number of group-by attributes for better performance.");
    }

    if (!query.top && query.groupBy.length > 0) {
        suggestions.push("Consider adding a TOP clause to limit the number of grouped results.");
    }

    if (query.aggregates.some((agg) => agg.distinct)) {
        suggestions.push("DISTINCT aggregates may be slower; use only when necessary.");
    }

    return suggestions;
}

// Made with Bob