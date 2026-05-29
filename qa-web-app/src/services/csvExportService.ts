/**
 * CSV Export Service
 * Provides comprehensive CSV export functionality with configurable options.
 */

import { IAttributeMetadata } from "../types";
import { formatValue } from "../utils/dataFormatter";

/**
 * CSV delimiter options.
 */
export enum CSVDelimiter {
    Comma = ",",
    Semicolon = ";",
    Tab = "\t",
    Pipe = "|"
}

/**
 * CSV export options.
 */
export interface ICSVExportOptions {
    /**
     * Filename (without extension).
     */
    filename: string;
    /**
     * Delimiter character.
     */
    delimiter?: CSVDelimiter;
    /**
     * Include column headers.
     */
    includeHeaders?: boolean;
    /**
     * Quote all values (not just those with special characters).
     */
    quoteAll?: boolean;
    /**
     * Line ending style.
     */
    lineEnding?: "\n" | "\r\n";
    /**
     * Include UTF-8 BOM (Byte Order Mark).
     */
    includeBOM?: boolean;
    /**
     * Custom quote character (default: double quote).
     */
    quoteChar?: string;
    /**
     * Escape character for quotes (default: double the quote char).
     */
    escapeChar?: string;
}

/**
 * Export data to CSV with configurable options.
 */
export function exportToCSV(
    data: any[],
    columns: IAttributeMetadata[],
    options: ICSVExportOptions
): void {
    const {
        filename,
        delimiter = CSVDelimiter.Comma,
        includeHeaders = true,
        quoteAll = false,
        lineEnding = "\n",
        includeBOM = true,
        quoteChar = '"',
        escapeChar = quoteChar + quoteChar
    } = options;

    const rows: string[] = [];

    // Add headers
    if (includeHeaders) {
        const headers = columns.map(col =>
            formatCSVValue(col.displayName, delimiter, quoteAll, quoteChar, escapeChar)
        );
        rows.push(headers.join(delimiter));
    }

    // Add data rows
    for (const item of data) {
        const values = columns.map(col => {
            const value = item[col.logicalName];
            const formatted = formatValue(value, col);
            return formatCSVValue(formatted, delimiter, quoteAll, quoteChar, escapeChar);
        });
        rows.push(values.join(delimiter));
    }

    // Create CSV content
    let csvContent = rows.join(lineEnding);

    // Add BOM for UTF-8 if requested
    if (includeBOM) {
        csvContent = "\uFEFF" + csvContent;
    }

    // Trigger download
    downloadCSV(csvContent, `${filename}.csv`);
}

/**
 * Format a value for CSV output.
 */
function formatCSVValue(
    value: string,
    delimiter: CSVDelimiter,
    quoteAll: boolean,
    quoteChar: string,
    escapeChar: string
): string {
    if (value === null || value === undefined) {
        return "";
    }

    const stringValue = String(value);

    // Check if value needs quoting
    const needsQuoting =
        quoteAll ||
        stringValue.includes(delimiter) ||
        stringValue.includes(quoteChar) ||
        stringValue.includes("\n") ||
        stringValue.includes("\r");

    if (needsQuoting) {
        // Escape quotes in the value
        const escaped = stringValue.replace(
            new RegExp(quoteChar, "g"),
            escapeChar
        );
        return `${quoteChar}${escaped}${quoteChar}`;
    }

    return stringValue;
}

/**
 * Download CSV file.
 */
function downloadCSV(content: string, filename: string): void {
    const blob = new Blob([content], {
        type: "text/csv;charset=utf-8;"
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
 * Export to TSV (Tab-Separated Values).
 */
export function exportToTSV(
    data: any[],
    columns: IAttributeMetadata[],
    filename: string
): void {
    exportToCSV(data, columns, {
        filename,
        delimiter: CSVDelimiter.Tab,
        includeHeaders: true,
        includeBOM: true
    });
}

/**
 * Export with custom delimiter.
 */
export function exportWithCustomDelimiter(
    data: any[],
    columns: IAttributeMetadata[],
    filename: string,
    delimiter: string
): void {
    // Validate delimiter
    if (!delimiter || delimiter.length === 0) {
        throw new Error("Delimiter cannot be empty");
    }

    // Use the delimiter as-is (cast to CSVDelimiter for type safety)
    exportToCSV(data, columns, {
        filename,
        delimiter: delimiter as CSVDelimiter,
        includeHeaders: true,
        includeBOM: true
    });
}

/**
 * Validate CSV export options.
 */
export function validateCSVOptions(options: ICSVExportOptions): {
    valid: boolean;
    errors: string[];
} {
    const errors: string[] = [];

    if (!options.filename || options.filename.trim().length === 0) {
        errors.push("Filename is required");
    }

    if (options.quoteChar && options.quoteChar.length !== 1) {
        errors.push("Quote character must be a single character");
    }

    if (options.delimiter && options.quoteChar) {
        if (options.delimiter === options.quoteChar) {
            errors.push("Delimiter and quote character cannot be the same");
        }
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

/**
 * Estimate CSV file size.
 */
export function estimateCSVSize(
    data: any[],
    columns: IAttributeMetadata[],
    options: Partial<ICSVExportOptions> = {}
): number {
    const {
        delimiter = CSVDelimiter.Comma,
        includeHeaders = true,
        includeBOM = true
    } = options;

    if (data.length === 0) {
        return 0;
    }

    let size = 0;

    // BOM size
    if (includeBOM) {
        size += 3; // UTF-8 BOM is 3 bytes
    }

    // Header size
    if (includeHeaders) {
        size += columns.reduce((sum, col) => sum + col.displayName.length + 1, 0);
    }

    // Estimate data size based on first row
    const sampleRow = data[0];
    let rowSize = 0;

    for (const col of columns) {
        const value = sampleRow[col.logicalName];
        const formatted = formatValue(value, col);
        rowSize += formatted.length + 1; // +1 for delimiter
    }

    // Multiply by number of rows
    size += rowSize * data.length;

    return size;
}

/**
 * Check if CSV export size is reasonable.
 */
export function isCSVSizeReasonable(
    data: any[],
    columns: IAttributeMetadata[],
    options: Partial<ICSVExportOptions> = {}
): boolean {
    const size = estimateCSVSize(data, columns, options);
    const maxSize = 100 * 1024 * 1024; // 100 MB limit
    return size <= maxSize;
}

/**
 * Parse CSV delimiter from string.
 */
export function parseDelimiter(delimiterStr: string): CSVDelimiter {
    switch (delimiterStr.toLowerCase()) {
        case "comma":
        case ",":
            return CSVDelimiter.Comma;
        case "semicolon":
        case ";":
            return CSVDelimiter.Semicolon;
        case "tab":
        case "\t":
        case "\\t":
            return CSVDelimiter.Tab;
        case "pipe":
        case "|":
            return CSVDelimiter.Pipe;
        default:
            return CSVDelimiter.Comma;
    }
}

/**
 * Get delimiter display name.
 */
export function getDelimiterDisplayName(delimiter: CSVDelimiter): string {
    switch (delimiter) {
        case CSVDelimiter.Comma:
            return "Comma (,)";
        case CSVDelimiter.Semicolon:
            return "Semicolon (;)";
        case CSVDelimiter.Tab:
            return "Tab";
        case CSVDelimiter.Pipe:
            return "Pipe (|)";
        default:
            return "Unknown";
    }
}

// Made with Bob