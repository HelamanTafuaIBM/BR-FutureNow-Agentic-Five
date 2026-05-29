/**
 * Data Transformer Utilities
 * Provides data transformation functions for export operations.
 */

import { IAttributeMetadata, AttributeType } from "../types";
import { formatValue } from "./dataFormatter";

/**
 * Transformation options.
 */
export interface ITransformationOptions {
    /**
     * Transform lookup values to display names.
     */
    transformLookups?: boolean;
    /**
     * Transform picklist values to labels.
     */
    transformPicklists?: boolean;
    /**
     * Format dates consistently.
     */
    formatDates?: boolean;
    /**
     * Date format string.
     */
    dateFormat?: string;
    /**
     * Format numbers with locale.
     */
    formatNumbers?: boolean;
    /**
     * Locale for number formatting.
     */
    locale?: string;
    /**
     * Handle null values.
     */
    nullValueReplacement?: string;
    /**
     * Custom transformations.
     */
    customTransformations?: Map<string, (value: any) => any>;
}

/**
 * Transform data for export.
 */
export function transformDataForExport(
    data: any[],
    columns: IAttributeMetadata[],
    options: ITransformationOptions = {}
): any[] {
    const {
        transformLookups = true,
        transformPicklists = true,
        formatDates = true,
        formatNumbers = true,
        nullValueReplacement = "",
        customTransformations
    } = options;

    return data.map(record => {
        const transformed: any = {};

        for (const column of columns) {
            const value = record[column.logicalName];
            
            // Handle null values
            if (value === null || value === undefined) {
                transformed[column.logicalName] = nullValueReplacement;
                continue;
            }

            // Apply custom transformation if available
            if (customTransformations?.has(column.logicalName)) {
                const customTransform = customTransformations.get(column.logicalName);
                transformed[column.logicalName] = customTransform!(value);
                continue;
            }

            // Apply standard transformations
            transformed[column.logicalName] = transformValue(
                value,
                column,
                {
                    transformLookups,
                    transformPicklists,
                    formatDates,
                    formatNumbers,
                    ...options
                }
            );
        }

        return transformed;
    });
}

/**
 * Transform a single value.
 */
function transformValue(
    value: any,
    column: IAttributeMetadata,
    options: ITransformationOptions
): any {
    // Handle lookup values
    if (column.attributeType === AttributeType.Lookup && options.transformLookups) {
        return transformLookupValue(value);
    }

    // Handle picklist values
    if (column.attributeType === AttributeType.Picklist && options.transformPicklists) {
        return transformPicklistValue(value);
    }

    // Handle date values
    if (column.attributeType === AttributeType.DateTime && options.formatDates) {
        return transformDateValue(value, options.dateFormat);
    }

    // Handle number values
    if (isNumericType(column.attributeType) && options.formatNumbers) {
        return transformNumberValue(value, column.attributeType, options.locale);
    }

    // Handle boolean values
    if (column.attributeType === AttributeType.Boolean) {
        return transformBooleanValue(value);
    }

    // Default: use standard formatter
    return formatValue(value, column);
}

/**
 * Transform lookup value to display name.
 */
function transformLookupValue(value: any): string {
    if (typeof value === "object" && value !== null) {
        // If value is an object with name property
        if (value.name) {
            return value.name;
        }
        // If value has formatted value
        if (value["@OData.Community.Display.V1.FormattedValue"]) {
            return value["@OData.Community.Display.V1.FormattedValue"];
        }
    }
    return String(value);
}

/**
 * Transform picklist value to label.
 */
function transformPicklistValue(value: any): string {
    if (typeof value === "object" && value !== null) {
        // If value has formatted value
        if (value["@OData.Community.Display.V1.FormattedValue"]) {
            return value["@OData.Community.Display.V1.FormattedValue"];
        }
        // If value has label property
        if (value.label) {
            return value.label;
        }
    }
    return String(value);
}

/**
 * Transform date value.
 */
function transformDateValue(value: any, format?: string): string {
    if (value instanceof Date) {
        return formatDate(value, format);
    }
    
    if (typeof value === "string") {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
            return formatDate(date, format);
        }
    }
    
    return String(value);
}

/**
 * Format date according to format string.
 */
function formatDate(date: Date, format?: string): string {
    if (!format) {
        // Default ISO format
        return date.toISOString();
    }

    // Simple format replacements
    let formatted = format;
    formatted = formatted.replace("YYYY", date.getFullYear().toString());
    formatted = formatted.replace("MM", String(date.getMonth() + 1).padStart(2, "0"));
    formatted = formatted.replace("DD", String(date.getDate()).padStart(2, "0"));
    formatted = formatted.replace("HH", String(date.getHours()).padStart(2, "0"));
    formatted = formatted.replace("mm", String(date.getMinutes()).padStart(2, "0"));
    formatted = formatted.replace("ss", String(date.getSeconds()).padStart(2, "0"));

    return formatted;
}

/**
 * Transform number value with locale formatting.
 */
function transformNumberValue(
    value: any,
    attributeType: AttributeType,
    locale?: string
): string {
    const num = Number(value);
    if (isNaN(num)) {
        return String(value);
    }

    const localeStr = locale || "en-US";

    // Format based on type
    switch (attributeType) {
        case AttributeType.Money:
            return num.toLocaleString(localeStr, {
                style: "currency",
                currency: "USD"
            });
        case AttributeType.Decimal:
        case AttributeType.Double:
            return num.toLocaleString(localeStr, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
        case AttributeType.Integer:
            return num.toLocaleString(localeStr, {
                maximumFractionDigits: 0
            });
        default:
            return num.toLocaleString(localeStr);
    }
}

/**
 * Transform boolean value.
 */
function transformBooleanValue(value: any): string {
    if (typeof value === "boolean") {
        return value ? "Yes" : "No";
    }
    if (typeof value === "number") {
        return value === 1 ? "Yes" : "No";
    }
    if (typeof value === "string") {
        const lower = value.toLowerCase();
        if (lower === "true" || lower === "1") return "Yes";
        if (lower === "false" || lower === "0") return "No";
    }
    return String(value);
}

/**
 * Check if attribute type is numeric.
 */
function isNumericType(attributeType: AttributeType): boolean {
    return (
        attributeType === AttributeType.Integer ||
        attributeType === AttributeType.Decimal ||
        attributeType === AttributeType.Double ||
        attributeType === AttributeType.Money
    );
}

/**
 * Transform column names to display names.
 */
export function transformColumnNames(
    data: any[],
    columns: IAttributeMetadata[]
): any[] {
    return data.map(record => {
        const transformed: any = {};
        for (const column of columns) {
            const value = record[column.logicalName];
            transformed[column.displayName] = value;
        }
        return transformed;
    });
}

/**
 * Filter columns for export.
 */
export function filterColumnsForExport(
    columns: IAttributeMetadata[],
    selectedColumns?: string[]
): IAttributeMetadata[] {
    if (!selectedColumns || selectedColumns.length === 0) {
        return columns;
    }

    return columns.filter(col => selectedColumns.includes(col.logicalName));
}

/**
 * Reorder columns for export.
 */
export function reorderColumns(
    columns: IAttributeMetadata[],
    order: string[]
): IAttributeMetadata[] {
    const columnMap = new Map(columns.map(col => [col.logicalName, col]));
    const reordered: IAttributeMetadata[] = [];

    for (const logicalName of order) {
        const column = columnMap.get(logicalName);
        if (column) {
            reordered.push(column);
        }
    }

    // Add any columns not in the order list
    for (const column of columns) {
        if (!order.includes(column.logicalName)) {
            reordered.push(column);
        }
    }

    return reordered;
}

/**
 * Create custom transformation function.
 */
export function createCustomTransformation(
    transformFn: (value: any) => any
): (value: any) => any {
    return transformFn;
}

// Made with Bob