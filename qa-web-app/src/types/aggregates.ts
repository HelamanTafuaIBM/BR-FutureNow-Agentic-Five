/**
 * Aggregate function types supported by FetchXML.
 */
export enum AggregateType {
    /**
     * Count all records (including nulls).
     */
    Count = "count",
    /**
     * Count non-null values in a specific column.
     */
    CountColumn = "countcolumn",
    /**
     * Sum numeric values.
     */
    Sum = "sum",
    /**
     * Average of numeric values.
     */
    Avg = "avg",
    /**
     * Minimum value.
     */
    Min = "min",
    /**
     * Maximum value.
     */
    Max = "max"
}

/**
 * Date grouping options for aggregate queries.
 */
export enum DateGrouping {
    /**
     * Group by day.
     */
    Day = "day",
    /**
     * Group by week.
     */
    Week = "week",
    /**
     * Group by month.
     */
    Month = "month",
    /**
     * Group by quarter.
     */
    Quarter = "quarter",
    /**
     * Group by year.
     */
    Year = "year"
}

/**
 * Represents an aggregate expression in a query.
 */
export interface IAggregateExpression {
    /**
     * Attribute logical name to aggregate.
     */
    attribute: string;
    /**
     * Type of aggregate function to apply.
     */
    aggregateType: AggregateType;
    /**
     * Alias for the aggregate result column.
     */
    alias: string;
    /**
     * Whether to apply DISTINCT before aggregating.
     */
    distinct?: boolean;
    /**
     * Entity name (for link-entity aggregates).
     */
    entityName?: string;
}

/**
 * Represents a group-by clause in an aggregate query.
 */
export interface IGroupBy {
    /**
     * Attribute logical name to group by.
     */
    attribute: string;
    /**
     * Alias for the grouped column.
     */
    alias: string;
    /**
     * Optional date grouping for datetime attributes.
     */
    dateGrouping?: DateGrouping;
    /**
     * Entity name (for link-entity group-by).
     */
    entityName?: string;
}

/**
 * Represents a complete aggregate query definition.
 */
export interface IAggregateQuery {
    /**
     * Primary entity logical name.
     */
    entityName: string;
    /**
     * Aggregate expressions to compute.
     */
    aggregates: IAggregateExpression[];
    /**
     * Group-by clauses.
     */
    groupBy: IGroupBy[];
    /**
     * Optional filter conditions.
     */
    filter?: import("./index").IQueryGroup;
    /**
     * Optional order-by expressions (using aliases).
     */
    orderBy?: IAggregateOrderExpression[];
    /**
     * Optional top record limit.
     */
    top?: number;
    /**
     * Optional link-entities for related entity aggregates.
     */
    linkEntities?: import("./relationships").ILinkEntity[];
}

/**
 * Order expression for aggregate queries (uses aliases).
 */
export interface IAggregateOrderExpression {
    /**
     * Alias of the aggregate or group-by column to sort.
     */
    alias: string;
    /**
     * Sort direction.
     */
    direction: "asc" | "desc";
}

/**
 * Result of an aggregate query execution.
 */
export interface IAggregateResult {
    /**
     * Aggregate result rows.
     */
    rows: IAggregateResultRow[];
    /**
     * Total count of result rows.
     */
    totalCount: number;
    /**
     * Execution time in milliseconds.
     */
    executionTime?: number;
}

/**
 * Single row in an aggregate result set.
 */
export interface IAggregateResultRow {
    /**
     * Key-value pairs where keys are aliases.
     */
    [alias: string]: string | number | boolean | null;
}

/**
 * Validation result for aggregate queries.
 */
export interface IAggregateValidationResult {
    /**
     * Whether the aggregate query is valid.
     */
    isValid: boolean;
    /**
     * Validation error messages.
     */
    errors: string[];
    /**
     * Validation warnings (non-blocking).
     */
    warnings: string[];
}

/**
 * Common aggregate query templates.
 */
export interface IAggregateTemplate {
    /**
     * Template identifier.
     */
    id: string;
    /**
     * Template display name.
     */
    name: string;
    /**
     * Template description.
     */
    description: string;
    /**
     * Entity name this template applies to.
     */
    entityName: string;
    /**
     * Pre-configured aggregate query.
     */
    query: IAggregateQuery;
}

/**
 * Checks if an aggregate type is numeric-only (sum, avg).
 */
export function isNumericAggregate(aggregateType: AggregateType): boolean {
    return aggregateType === AggregateType.Sum || aggregateType === AggregateType.Avg;
}

/**
 * Checks if an aggregate type requires an attribute.
 */
export function requiresAttribute(aggregateType: AggregateType): boolean {
    return aggregateType !== AggregateType.Count;
}

/**
 * Gets the display name for an aggregate type.
 */
export function getAggregateTypeDisplayName(aggregateType: AggregateType): string {
    switch (aggregateType) {
        case AggregateType.Count:
            return "Count";
        case AggregateType.CountColumn:
            return "Count (Column)";
        case AggregateType.Sum:
            return "Sum";
        case AggregateType.Avg:
            return "Average";
        case AggregateType.Min:
            return "Minimum";
        case AggregateType.Max:
            return "Maximum";
        default:
            return aggregateType;
    }
}

/**
 * Gets the display name for a date grouping.
 */
export function getDateGroupingDisplayName(dateGrouping: DateGrouping): string {
    switch (dateGrouping) {
        case DateGrouping.Day:
            return "Day";
        case DateGrouping.Week:
            return "Week";
        case DateGrouping.Month:
            return "Month";
        case DateGrouping.Quarter:
            return "Quarter";
        case DateGrouping.Year:
            return "Year";
        default:
            return dateGrouping;
    }
}

// Made with Bob