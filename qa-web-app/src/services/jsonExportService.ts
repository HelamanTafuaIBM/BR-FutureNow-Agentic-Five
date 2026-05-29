/**
 * JSON Export Service
 * Provides JSON export functionality with various formatting options.
 */

import { IAttributeMetadata } from "../types";
import { formatValue } from "../utils/dataFormatter";

/**
 * JSON export options.
 */
export interface IJSONExportOptions {
    /**
     * Filename (without extension).
     */
    filename: string;
    /**
     * Pretty print (indented) JSON.
     */
    prettyPrint?: boolean;
    /**
     * Indentation spaces (when pretty printing).
     */
    indent?: number;
    /**
     * Include metadata in export.
     */
    includeMetadata?: boolean;
    /**
     * Metadata to include.
     */
    metadata?: {
        entityName?: string;
        exportDate?: Date;
        recordCount?: number;
        columns?: string[];
    };
    /**
     * Transform data before export.
     */
    transformData?: boolean;
}

/**
 * Export data to JSON format.
 */
export function exportToJSON(
    data: any[],
    columns: IAttributeMetadata[],
    options: IJSONExportOptions
): void {
    const {
        filename,
        prettyPrint = true,
        indent = 2,
        includeMetadata = false,
        metadata,
        transformData = true
    } = options;

    // Transform data if requested
    const exportData = transformData
        ? transformDataForExport(data, columns)
        : data;

    // Create export object
    const exportObject: any = includeMetadata && metadata
        ? {
            metadata: {
                entityName: metadata.entityName,
                exportDate: metadata.exportDate?.toISOString(),
                recordCount: metadata.recordCount || data.length,
                columns: metadata.columns || columns.map(c => c.logicalName)
            },
            data: exportData
        }
        : exportData;

    // Convert to JSON string
    const jsonContent = prettyPrint
        ? JSON.stringify(exportObject, null, indent)
        : JSON.stringify(exportObject);

    // Trigger download
    downloadJSON(jsonContent, `${filename}.json`);
}

/**
 * Transform data for export (format values).
 */
function transformDataForExport(
    data: any[],
    columns: IAttributeMetadata[]
): any[] {
    return data.map(item => {
        const transformed: any = {};
        for (const col of columns) {
            const value = item[col.logicalName];
            transformed[col.logicalName] = formatValue(value, col);
        }
        return transformed;
    });
}

/**
 * Download JSON file.
 */
function downloadJSON(content: string, filename: string): void {
    const blob = new Blob([content], {
        type: "application/json;charset=utf-8;"
    });

    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";

    document.body.appendChild(link);
    link.click();

    // Cleanup
    setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, 100);
}

/**
 * Export as JSON Lines (JSONL) format.
 * Each record is a separate JSON object on its own line.
 */
export function exportToJSONL(
    data: any[],
    columns: IAttributeMetadata[],
    filename: string
): void {
    const transformedData = transformDataForExport(data, columns);
    const lines = transformedData.map(item => JSON.stringify(item));
    const content = lines.join("\n");

    const blob = new Blob([content], {
        type: "application/x-ndjson;charset=utf-8;"
    });

    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.setAttribute("href", url);
    link.setAttribute("download", `${filename}.jsonl`);
    link.style.visibility = "hidden";

    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, 100);
}

/**
 * Export with schema information.
 */
export function exportWithSchema(
    data: any[],
    columns: IAttributeMetadata[],
    filename: string
): void {
    const schema = {
        $schema: "http://json-schema.org/draft-07/schema#",
        type: "object",
        properties: columns.reduce((props: any, col) => {
            props[col.logicalName] = {
                type: getJSONSchemaType(col.attributeType),
                title: col.displayName
            };
            return props;
        }, {})
    };

    const exportObject = {
        schema,
        data: transformDataForExport(data, columns)
    };

    const jsonContent = JSON.stringify(exportObject, null, 2);
    downloadJSON(jsonContent, `${filename}.json`);
}

/**
 * Get JSON Schema type from attribute type.
 */
function getJSONSchemaType(attributeType: string): string {
    switch (attributeType) {
        case "Integer":
        case "Decimal":
        case "Double":
        case "Money":
            return "number";
        case "Boolean":
            return "boolean";
        case "DateTime":
            return "string"; // ISO 8601 format
        default:
            return "string";
    }
}

/**
 * Estimate JSON file size.
 */
export function estimateJSONSize(
    data: any[],
    columns: IAttributeMetadata[],
    options: Partial<IJSONExportOptions> = {}
): number {
    if (data.length === 0) {
        return 0;
    }

    const { prettyPrint = true, indent = 2 } = options;

    // Create sample export
    const sampleData = data.slice(0, 1);
    const sampleJSON = prettyPrint
        ? JSON.stringify(sampleData, null, indent)
        : JSON.stringify(sampleData);

    // Estimate based on sample
    const sampleSize = new Blob([sampleJSON]).size;
    return sampleSize * data.length;
}

/**
 * Validate JSON export options.
 */
export function validateJSONOptions(options: IJSONExportOptions): {
    valid: boolean;
    errors: string[];
} {
    const errors: string[] = [];

    if (!options.filename || options.filename.trim().length === 0) {
        errors.push("Filename is required");
    }

    if (options.indent !== undefined && (options.indent < 0 || options.indent > 10)) {
        errors.push("Indent must be between 0 and 10");
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

// Made with Bob