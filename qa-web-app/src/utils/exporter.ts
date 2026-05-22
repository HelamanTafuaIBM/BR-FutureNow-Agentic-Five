/**
 * Export utilities for exporting query results to various formats.
 * Supports CSV and Excel (XLSX) export with proper formatting.
 */

import { IAttributeMetadata } from "../types";
import { formatValue } from "./dataFormatter";

/**
 * Export format options.
 */
export enum ExportFormat {
    CSV = "csv",
    Excel = "xlsx"
}

/**
 * Export options configuration.
 */
export interface IExportOptions {
    /**
     * Export format (CSV or Excel).
     */
    format: ExportFormat;
    /**
     * Include column headers in export.
     */
    includeHeaders: boolean;
    /**
     * Filename for the exported file (without extension).
     */
    filename: string;
    /**
     * Export all results or only current page.
     */
    exportAll: boolean;
}

/**
 * Export data to CSV format.
 */
export function exportToCSV(
    data: any[],
    columns: IAttributeMetadata[],
    options: Partial<IExportOptions> = {}
): void {
    const {
        includeHeaders = true,
        filename = "export"
    } = options;

    const rows: string[] = [];

    // Add headers
    if (includeHeaders) {
        const headers = columns.map(col => escapeCSVValue(col.displayName));
        rows.push(headers.join(","));
    }

    // Add data rows
    for (const item of data) {
        const values = columns.map(col => {
            const value = item[col.logicalName];
            const formatted = formatValue(value, col);
            return escapeCSVValue(formatted);
        });
        rows.push(values.join(","));
    }

    // Create CSV content
    const csvContent = rows.join("\n");

    // Trigger download
    downloadFile(csvContent, `${filename}.csv`, "text/csv;charset=utf-8;");
}

/**
 * Export data to Excel format (basic CSV with .xlsx extension).
 * Note: For true XLSX format, consider using a library like xlsx or exceljs.
 */
export function exportToExcel(
    data: any[],
    columns: IAttributeMetadata[],
    options: Partial<IExportOptions> = {}
): void {
    // For now, export as CSV with .xlsx extension
    // In production, use a proper Excel library
    const {
        includeHeaders = true,
        filename = "export"
    } = options;

    const rows: string[] = [];

    // Add headers
    if (includeHeaders) {
        const headers = columns.map(col => escapeCSVValue(col.displayName));
        rows.push(headers.join("\t")); // Use tab delimiter for Excel
    }

    // Add data rows
    for (const item of data) {
        const values = columns.map(col => {
            const value = item[col.logicalName];
            const formatted = formatValue(value, col);
            return escapeCSVValue(formatted);
        });
        rows.push(values.join("\t"));
    }

    // Create content
    const content = rows.join("\n");

    // Trigger download
    downloadFile(content, `${filename}.xlsx`, "application/vnd.ms-excel;charset=utf-8;");
}

/**
 * Escape CSV values to handle special characters.
 */
function escapeCSVValue(value: string): string {
    if (value === null || value === undefined) {
        return "";
    }

    const stringValue = String(value);

    // Check if value needs escaping
    if (
        stringValue.includes(",") ||
        stringValue.includes('"') ||
        stringValue.includes("\n") ||
        stringValue.includes("\r")
    ) {
        // Escape double quotes by doubling them
        const escaped = stringValue.replace(/"/g, '""');
        return `"${escaped}"`;
    }

    return stringValue;
}

/**
 * Trigger browser download of a file.
 */
function downloadFile(content: string, filename: string, mimeType: string): void {
    // Create blob
    const blob = new Blob([content], { type: mimeType });

    // Create download link
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";

    // Trigger download
    document.body.appendChild(link);
    link.click();

    // Cleanup
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Export data based on format option.
 */
export function exportData(
    data: any[],
    columns: IAttributeMetadata[],
    options: Partial<IExportOptions> = {}
): void {
    const format = options.format || ExportFormat.CSV;

    switch (format) {
        case ExportFormat.CSV:
            exportToCSV(data, columns, options);
            break;
        case ExportFormat.Excel:
            exportToExcel(data, columns, options);
            break;
        default:
            throw new Error(`Unsupported export format: ${format}`);
    }
}

/**
 * Generate a filename based on entity name and current date.
 */
export function generateExportFilename(entityName: string, format: ExportFormat): string {
    const date = new Date();
    const dateStr = date.toISOString().split("T")[0].replace(/-/g, "");
    const timeStr = date.toTimeString().split(" ")[0].replace(/:/g, "");
    return `${entityName}_export_${dateStr}_${timeStr}`;
}

/**
 * Estimate export size in bytes.
 */
export function estimateExportSize(data: any[], columns: IAttributeMetadata[]): number {
    if (data.length === 0) {
        return 0;
    }

    // Estimate based on first row
    const sampleRow = data[0];
    let rowSize = 0;

    for (const col of columns) {
        const value = sampleRow[col.logicalName];
        const formatted = formatValue(value, col);
        rowSize += formatted.length + 1; // +1 for delimiter
    }

    // Multiply by number of rows and add header size
    const headerSize = columns.reduce((sum, col) => sum + col.displayName.length + 1, 0);
    return headerSize + (rowSize * data.length);
}

/**
 * Check if export size is within reasonable limits.
 */
export function isExportSizeReasonable(data: any[], columns: IAttributeMetadata[]): boolean {
    const size = estimateExportSize(data, columns);
    const maxSize = 50 * 1024 * 1024; // 50 MB limit
    return size <= maxSize;
}

// Made with Bob