/**
 * Data formatting utilities for displaying query results in the grid.
 * Handles type-specific formatting for all Dataverse attribute types.
 */

import { AttributeType, IAttributeMetadata, IOptionSetValue } from "../types";

/**
 * Format a value based on its attribute type for display in the results grid.
 */
export function formatValue(
    value: any,
    attribute: IAttributeMetadata
): string {
    if (value === null || value === undefined) {
        return "";
    }

    switch (attribute.attributeType) {
        case AttributeType.String:
        case AttributeType.Memo:
            return formatStringValue(value, attribute.maxLength);
        
        case AttributeType.Integer:
        case AttributeType.BigInt:
            return formatIntegerValue(value);
        
        case AttributeType.Decimal:
        case AttributeType.Double:
            return formatDecimalValue(value);
        
        case AttributeType.Money:
            return formatMoneyValue(value);
        
        case AttributeType.DateTime:
            return formatDateValue(value);
        
        case AttributeType.Boolean:
            return formatBooleanValue(value);
        
        case AttributeType.Lookup:
        case AttributeType.Customer:
        case AttributeType.Owner:
            return formatLookupValue(value);
        
        case AttributeType.Picklist:
            return formatPicklistValue(value, attribute.options);
        
        case AttributeType.MultiSelectPicklist:
            return formatMultiSelectPicklistValue(value, attribute.options);
        
        case AttributeType.Uniqueidentifier:
            return formatGuidValue(value);
        
        default:
            return String(value);
    }
}

/**
 * Format string values with optional truncation.
 */
export function formatStringValue(value: string, maxLength?: number): string {
    const stringValue = String(value);
    
    // Truncate long strings for display
    const displayMaxLength = 100;
    if (stringValue.length > displayMaxLength) {
        return stringValue.substring(0, displayMaxLength) + "...";
    }
    
    return stringValue;
}

/**
 * Format integer values with thousand separators.
 */
export function formatIntegerValue(value: number): string {
    return new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 0
    }).format(value);
}

/**
 * Format decimal values with 2 decimal places.
 */
export function formatDecimalValue(value: number): string {
    return new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(value);
}

/**
 * Format money values with currency symbol and formatting.
 */
export function formatMoneyValue(value: number | { value: number; currency?: string }): string {
    let amount: number;
    let currency = "USD";
    
    if (typeof value === "object" && value !== null) {
        amount = value.value;
        currency = value.currency || "USD";
    } else {
        amount = value;
    }
    
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

/**
 * Format date/time values in localized format.
 */
export function formatDateValue(value: string | Date): string {
    const date = typeof value === "string" ? new Date(value) : value;
    
    if (isNaN(date.getTime())) {
        return String(value);
    }
    
    return new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    }).format(date);
}

/**
 * Format boolean values as Yes/No.
 */
export function formatBooleanValue(value: boolean | number): string {
    // Dataverse returns 0/1 for boolean values
    const boolValue = typeof value === "number" ? value === 1 : value;
    return boolValue ? "Yes" : "No";
}

/**
 * Format lookup values - extract display name from lookup object.
 */
export function formatLookupValue(value: any): string {
    if (typeof value === "string") {
        return value;
    }
    
    // Dataverse lookup format: { id: "guid", name: "Display Name", entityType: "entity" }
    if (value && typeof value === "object") {
        return value.name || value.Name || value.id || String(value);
    }
    
    return String(value);
}

/**
 * Format picklist values - convert numeric value to label.
 */
export function formatPicklistValue(value: number, options?: IOptionSetValue[]): string {
    if (!options || options.length === 0) {
        return String(value);
    }
    
    const option = options.find(opt => opt.value === value);
    return option ? option.label : String(value);
}

/**
 * Format multi-select picklist values - convert array of numeric values to comma-separated labels.
 */
export function formatMultiSelectPicklistValue(value: number | number[], options?: IOptionSetValue[]): string {
    const values = Array.isArray(value) ? value : [value];
    
    if (!options || options.length === 0) {
        return values.join(", ");
    }
    
    const labels = values.map(val => {
        const option = options.find(opt => opt.value === val);
        return option ? option.label : String(val);
    });
    
    return labels.join(", ");
}

/**
 * Format GUID values - display in standard format.
 */
export function formatGuidValue(value: string): string {
    // Remove braces if present and convert to lowercase
    return String(value).replace(/[{}]/g, "").toLowerCase();
}

/**
 * Truncate text for display with ellipsis.
 */
export function truncateText(text: string, maxLength: number): string {
    if (text.length <= maxLength) {
        return text;
    }
    return text.substring(0, maxLength) + "...";
}

/**
 * Get a tooltip text for truncated values.
 */
export function getTooltipText(value: any, attribute: IAttributeMetadata): string | undefined {
    const formatted = formatValue(value, attribute);
    
    // Show tooltip for truncated strings
    if (attribute.attributeType === AttributeType.String || attribute.attributeType === AttributeType.Memo) {
        const stringValue = String(value);
        if (stringValue.length > 100) {
            return stringValue;
        }
    }
    
    return undefined;
}

// Made with Bob