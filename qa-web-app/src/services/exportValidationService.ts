/**
 * Export Validation Service
 * Provides comprehensive validation for export operations.
 */

import { IAttributeMetadata } from "../types";
import { ExportFormat, IUnifiedExportOptions } from "./unifiedExportService";
import { estimateCSVSize } from "./csvExportService";
import { estimateJSONSize } from "./jsonExportService";
import { estimateXMLSize } from "./xmlExportService";

/**
 * Validation result.
 */
export interface IValidationResult {
    /**
     * Whether validation passed.
     */
    valid: boolean;
    /**
     * Validation errors (blocking issues).
     */
    errors: string[];
    /**
     * Validation warnings (non-blocking issues).
     */
    warnings: string[];
    /**
     * Informational messages.
     */
    info: string[];
}

/**
 * Export size limits (in bytes).
 */
const SIZE_LIMITS = {
    [ExportFormat.Excel]: 100 * 1024 * 1024, // 100 MB
    [ExportFormat.CSV]: 200 * 1024 * 1024,   // 200 MB
    [ExportFormat.TSV]: 200 * 1024 * 1024,   // 200 MB
    [ExportFormat.JSON]: 150 * 1024 * 1024,  // 150 MB
    [ExportFormat.JSONL]: 150 * 1024 * 1024, // 150 MB
    [ExportFormat.XML]: 100 * 1024 * 1024,   // 100 MB
    [ExportFormat.FetchXML]: 10 * 1024 * 1024 // 10 MB
};

/**
 * Record count limits.
 */
const RECORD_LIMITS = {
    [ExportFormat.Excel]: 1048576, // Excel row limit
    [ExportFormat.CSV]: 10000000,  // 10 million
    [ExportFormat.TSV]: 10000000,  // 10 million
    [ExportFormat.JSON]: 5000000,  // 5 million
    [ExportFormat.JSONL]: 5000000, // 5 million
    [ExportFormat.XML]: 1000000,   // 1 million
    [ExportFormat.FetchXML]: 1     // N/A for FetchXML
};

/**
 * Validate export operation.
 */
export function validateExport(
    data: any[],
    columns: IAttributeMetadata[],
    options: IUnifiedExportOptions
): IValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const info: string[] = [];

    // Validate basic requirements
    validateBasicRequirements(options, errors);

    // Validate data
    validateData(data, columns, errors, warnings);

    // Validate format-specific requirements
    validateFormatRequirements(options, errors, warnings);

    // Validate size limits
    validateSizeLimits(data, columns, options, errors, warnings);

    // Validate record count
    validateRecordCount(data.length, options.format, errors, warnings);

    // Validate filename
    validateFilename(options.filename, errors, warnings);

    // Add informational messages
    addInformationalMessages(data, columns, options, info);

    return {
        valid: errors.length === 0,
        errors,
        warnings,
        info
    };
}

/**
 * Validate basic requirements.
 */
function validateBasicRequirements(
    options: IUnifiedExportOptions,
    errors: string[]
): void {
    if (!options.filename || options.filename.trim().length === 0) {
        errors.push("Filename is required");
    }

    if (!options.format) {
        errors.push("Export format is required");
    }

    if (options.format === ExportFormat.FetchXML && !options.fetchXml) {
        errors.push("FetchXML is required for FetchXML export");
    }
}

/**
 * Validate data.
 */
function validateData(
    data: any[],
    columns: IAttributeMetadata[],
    errors: string[],
    warnings: string[]
): void {
    if (!data || data.length === 0) {
        warnings.push("No data to export");
    }

    if (!columns || columns.length === 0) {
        errors.push("No columns specified for export");
    }

    // Check for empty columns
    if (columns.length > 0) {
        const emptyColumns = columns.filter(col => 
            !col.logicalName || col.logicalName.trim().length === 0
        );
        if (emptyColumns.length > 0) {
            errors.push(`${emptyColumns.length} column(s) have empty logical names`);
        }
    }
}

/**
 * Validate format-specific requirements.
 */
function validateFormatRequirements(
    options: IUnifiedExportOptions,
    errors: string[],
    warnings: string[]
): void {
    switch (options.format) {
        case ExportFormat.Excel:
            if (options.includeQueryDetails && !options.entityName) {
                warnings.push("Entity name recommended for query details sheet");
            }
            break;

        case ExportFormat.CSV:
        case ExportFormat.TSV:
            if (!options.csvDelimiter && options.format === ExportFormat.CSV) {
                warnings.push("No delimiter specified, using default comma");
            }
            break;

        case ExportFormat.JSON:
        case ExportFormat.XML:
            if (options.includeMetadata && !options.entityName) {
                warnings.push("Entity name recommended for metadata");
            }
            break;

        case ExportFormat.FetchXML:
            if (!options.entityName) {
                errors.push("Entity name is required for FetchXML export");
            }
            break;
    }
}

/**
 * Validate size limits.
 */
function validateSizeLimits(
    data: any[],
    columns: IAttributeMetadata[],
    options: IUnifiedExportOptions,
    errors: string[],
    warnings: string[]
): void {
    const format = options.format;
    const limit = SIZE_LIMITS[format];

    if (!limit) {
        return;
    }

    let estimatedSize = 0;

    try {
        switch (format) {
            case ExportFormat.CSV:
            case ExportFormat.TSV:
                estimatedSize = estimateCSVSize(data, columns, options);
                break;
            case ExportFormat.JSON:
            case ExportFormat.JSONL:
                estimatedSize = estimateJSONSize(data, columns, options);
                break;
            case ExportFormat.XML:
                estimatedSize = estimateXMLSize(data, columns, options);
                break;
            case ExportFormat.Excel:
                // Rough estimate for Excel
                estimatedSize = estimateCSVSize(data, columns, options) * 1.5;
                break;
        }

        if (estimatedSize > limit) {
            errors.push(
                `Estimated export size (${formatBytes(estimatedSize)}) exceeds limit (${formatBytes(limit)})`
            );
        } else if (estimatedSize > limit * 0.8) {
            warnings.push(
                `Export size (${formatBytes(estimatedSize)}) is approaching limit (${formatBytes(limit)})`
            );
        }
    } catch (error) {
        warnings.push("Unable to estimate export size");
    }
}

/**
 * Validate record count.
 */
function validateRecordCount(
    recordCount: number,
    format: ExportFormat,
    errors: string[],
    warnings: string[]
): void {
    const limit = RECORD_LIMITS[format];

    if (!limit) {
        return;
    }

    if (recordCount > limit) {
        errors.push(
            `Record count (${recordCount.toLocaleString()}) exceeds ${format} limit (${limit.toLocaleString()})`
        );
    } else if (recordCount > limit * 0.9) {
        warnings.push(
            `Record count (${recordCount.toLocaleString()}) is approaching ${format} limit (${limit.toLocaleString()})`
        );
    }

    // Warn for large datasets
    if (recordCount > 10000) {
        warnings.push(
            `Large dataset (${recordCount.toLocaleString()} records) may take several minutes to export`
        );
    }
}

/**
 * Validate filename.
 */
function validateFilename(
    filename: string,
    errors: string[],
    warnings: string[]
): void {
    if (!filename) {
        return;
    }

    // Check for invalid characters
    const invalidChars = /[<>:"/\\|?*]/g;
    if (invalidChars.test(filename)) {
        errors.push("Filename contains invalid characters: < > : \" / \\ | ? *");
    }

    // Check length
    if (filename.length > 200) {
        warnings.push("Filename is very long and may be truncated");
    }

    // Check for reserved names (Windows)
    const reservedNames = ["CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", 
                          "COM5", "COM6", "COM7", "COM8", "COM9", "LPT1", "LPT2", 
                          "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9"];
    const upperFilename = filename.toUpperCase();
    if (reservedNames.includes(upperFilename)) {
        errors.push(`Filename "${filename}" is a reserved system name`);
    }
}

/**
 * Add informational messages.
 */
function addInformationalMessages(
    data: any[],
    columns: IAttributeMetadata[],
    options: IUnifiedExportOptions,
    info: string[]
): void {
    info.push(`Exporting ${data.length.toLocaleString()} record(s)`);
    info.push(`${columns.length} column(s) selected`);
    
    if (options.includeHeaders) {
        info.push("Column headers will be included");
    }

    if (options.prettyPrint) {
        info.push("Output will be formatted for readability");
    }

    if (options.includeMetadata) {
        info.push("Metadata will be included in export");
    }
}

/**
 * Format bytes for display.
 */
function formatBytes(bytes: number): string {
    if (bytes === 0) return "0 Bytes";

    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

/**
 * Check if export requires user confirmation.
 */
export function requiresConfirmation(
    data: any[],
    format: ExportFormat
): boolean {
    // Require confirmation for large datasets
    if (data.length > 10000) {
        return true;
    }

    // Require confirmation for Excel with many records (approaching limit)
    if (format === ExportFormat.Excel && data.length > 500000) {
        return true;
    }

    return false;
}

/**
 * Get export recommendations.
 */
export function getExportRecommendations(
    data: any[],
    columns: IAttributeMetadata[],
    format: ExportFormat
): string[] {
    const recommendations: string[] = [];

    // Recommend chunking for large datasets
    if (data.length > 5000) {
        recommendations.push("Consider exporting in smaller batches for better performance");
    }

    // Recommend CSV for very large datasets
    if (data.length > 100000 && format !== ExportFormat.CSV) {
        recommendations.push("CSV format is recommended for very large datasets");
    }

    // Recommend compression for large exports
    if (data.length > 50000) {
        recommendations.push("Consider compressing the exported file");
    }

    // Recommend limiting columns
    if (columns.length > 50) {
        recommendations.push("Consider selecting only necessary columns to reduce file size");
    }

    return recommendations;
}

// Made with Bob