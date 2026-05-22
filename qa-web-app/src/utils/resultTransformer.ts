/**
 * Result transformation utilities for converting raw Dataverse responses
 * into display-ready formats.
 */

import {
    AttributeType,
    IAttributeMetadata,
    IEntityMetadata,
    IOptionSetValue,
    isLookupAttribute,
    isPicklistAttribute
} from "../types";

/**
 * Transform raw Dataverse results to display format.
 */
export function transformResults(
    rawData: Record<string, unknown>[],
    metadata: IEntityMetadata
): Record<string, unknown>[] {
    const attributeMap = new Map(
        metadata.attributes.map(attr => [attr.logicalName, attr])
    );

    return rawData.map(record => transformRecord(record, attributeMap));
}

/**
 * Transform a single record with attribute metadata.
 */
export function transformRecord(
    record: Record<string, unknown>,
    attributeMap: Map<string, IAttributeMetadata>
): Record<string, unknown> {
    const transformed: Record<string, unknown> = {};

    Object.keys(record).forEach(key => {
        const value = record[key];
        const attribute = attributeMap.get(key);

        if (!attribute) {
            // Keep unknown attributes as-is
            transformed[key] = value;
            return;
        }

        transformed[key] = formatAttributeValue(value, attribute);
    });

    return transformed;
}

/**
 * Format a value based on attribute type.
 */
export function formatAttributeValue(
    value: unknown,
    attribute: IAttributeMetadata
): string {
    if (value === null || value === undefined) {
        return "";
    }

    switch (attribute.attributeType) {
        case AttributeType.String:
        case AttributeType.Memo:
            return formatStringValue(value);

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
 * Format string values with truncation for long text.
 */
export function formatStringValue(value: unknown): string {
    const str = String(value);
    const maxLength = 100;

    if (str.length > maxLength) {
        return `${str.substring(0, maxLength)}...`;
    }

    return str;
}

/**
 * Format integer values with thousand separators.
 */
export function formatIntegerValue(value: unknown): string {
    const num = Number(value);

    if (Number.isNaN(num)) {
        return String(value);
    }

    return num.toLocaleString("en-US", {
        maximumFractionDigits: 0
    });
}

/**
 * Format decimal values with 2 decimal places.
 */
export function formatDecimalValue(value: unknown): string {
    const num = Number(value);

    if (Number.isNaN(num)) {
        return String(value);
    }

    return num.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

/**
 * Format money values with currency symbol.
 */
export function formatMoneyValue(value: unknown): string {
    const num = Number(value);

    if (Number.isNaN(num)) {
        return String(value);
    }

    return num.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

/**
 * Format date/time values in localized format.
 */
export function formatDateValue(value: unknown): string {
    if (!value) {
        return "";
    }

    const date = value instanceof Date ? value : new Date(String(value));

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString("en-US", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}

/**
 * Format boolean values as Yes/No.
 */
export function formatBooleanValue(value: unknown): string {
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
 * Format lookup values (display name or GUID).
 */
export function formatLookupValue(value: unknown): string {
    if (!value) {
        return "";
    }

    // If value is an object with formatted value
    if (typeof value === "object" && value !== null) {
        const obj = value as Record<string, unknown>;

        // Check for formatted value (e.g., _customerid_value@OData.Community.Display.V1.FormattedValue)
        const formattedKey = Object.keys(obj).find(key =>
            key.includes("@OData.Community.Display.V1.FormattedValue")
        );

        if (formattedKey) {
            return String(obj[formattedKey]);
        }

        // Check for name property
        if ("name" in obj) {
            return String(obj.name);
        }

        // Check for id property
        if ("id" in obj) {
            return formatGuidValue(obj.id);
        }
    }

    // If it's a GUID string
    if (typeof value === "string" && isGuid(value)) {
        return formatGuidValue(value);
    }

    return String(value);
}

/**
 * Format picklist value using option set metadata.
 */
export function formatPicklistValue(
    value: unknown,
    options?: IOptionSetValue[]
): string {
    if (value === null || value === undefined) {
        return "";
    }

    const numValue = Number(value);

    if (Number.isNaN(numValue)) {
        return String(value);
    }

    if (!options || options.length === 0) {
        return String(numValue);
    }

    const option = options.find(opt => opt.value === numValue);
    return option ? option.label : String(numValue);
}

/**
 * Format multi-select picklist values.
 */
export function formatMultiSelectPicklistValue(
    value: unknown,
    options?: IOptionSetValue[]
): string {
    if (!value) {
        return "";
    }

    // Multi-select values can be comma-separated string or array
    let values: number[] = [];

    if (typeof value === "string") {
        values = value.split(",").map(v => Number(v.trim())).filter(v => !Number.isNaN(v));
    } else if (Array.isArray(value)) {
        values = value.map(v => Number(v)).filter(v => !Number.isNaN(v));
    } else {
        return String(value);
    }

    if (values.length === 0) {
        return "";
    }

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
 * Format GUID values (remove braces, lowercase).
 */
export function formatGuidValue(value: unknown): string {
    if (!value) {
        return "";
    }

    const str = String(value);
    return str.replace(/[{}]/g, "").toLowerCase();
}

/**
 * Check if a string looks like a GUID.
 */
function isGuid(value: string): boolean {
    const guidPattern = /^[{]?[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}[}]?$/;
    return guidPattern.test(value);
}

/**
 * Extract formatted value from OData response.
 */
export function extractFormattedValue(
    record: Record<string, unknown>,
    attributeName: string
): string | null {
    const formattedKey = `${attributeName}@OData.Community.Display.V1.FormattedValue`;

    if (formattedKey in record) {
        return String(record[formattedKey]);
    }

    return null;
}

/**
 * Extract lookup name from OData response.
 */
export function extractLookupName(
    record: Record<string, unknown>,
    attributeName: string
): string | null {
    // Try formatted value first
    const formatted = extractFormattedValue(record, `_${attributeName}_value`);
    if (formatted) {
        return formatted;
    }

    // Try direct lookup property
    const lookupKey = `_${attributeName}_value`;
    if (lookupKey in record) {
        return formatGuidValue(record[lookupKey]);
    }

    return null;
}

// Made with Bob