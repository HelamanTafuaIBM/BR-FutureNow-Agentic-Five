/**
 * Excel Export Service
 * Provides comprehensive Excel export functionality with formatting using SheetJS (xlsx).
 */

import * as XLSX from "xlsx";
import { IAttributeMetadata, AttributeType } from "../types";
import { formatValue } from "../utils/dataFormatter";

/**
 * Excel export options.
 */
export interface IExcelExportOptions {
    /**
     * Filename (without extension).
     */
    filename: string;
    /**
     * Include column headers.
     */
    includeHeaders?: boolean;
    /**
     * Freeze header row.
     */
    freezeHeader?: boolean;
    /**
     * Auto-size columns.
     */
    autoSizeColumns?: boolean;
    /**
     * Add filters to header row.
     */
    addFilters?: boolean;
    /**
     * Include query details sheet.
     */
    includeQueryDetails?: boolean;
    /**
     * Query details (for details sheet).
     */
    queryDetails?: {
        entityName: string;
        fetchXml?: string;
        executionDate: Date;
        recordCount: number;
        userName?: string;
    };
    /**
     * Sheet name for data.
     */
    sheetName?: string;
}

/**
 * Export data to Excel with professional formatting.
 */
export function exportToExcel(
    data: any[],
    columns: IAttributeMetadata[],
    options: IExcelExportOptions
): void {
    const {
        filename,
        includeHeaders = true,
        freezeHeader = true,
        autoSizeColumns = true,
        addFilters = true,
        includeQueryDetails = false,
        queryDetails,
        sheetName = "Data"
    } = options;

    // Create workbook
    const workbook = XLSX.utils.book_new();

    // Create data sheet
    const dataSheet = createDataSheet(data, columns, {
        includeHeaders,
        freezeHeader,
        addFilters
    });

    // Add data sheet to workbook
    XLSX.utils.book_append_sheet(workbook, dataSheet, sheetName);

    // Auto-size columns if requested
    if (autoSizeColumns) {
        applyAutoSizeColumns(dataSheet, columns, data);
    }

    // Add query details sheet if requested
    if (includeQueryDetails && queryDetails) {
        const detailsSheet = createQueryDetailsSheet(queryDetails);
        XLSX.utils.book_append_sheet(workbook, detailsSheet, "Query Details");
    }

    // Generate Excel file and trigger download
    XLSX.writeFile(workbook, `${filename}.xlsx`);
}

/**
 * Create data sheet with formatting.
 */
function createDataSheet(
    data: any[],
    columns: IAttributeMetadata[],
    options: {
        includeHeaders: boolean;
        freezeHeader: boolean;
        addFilters: boolean;
    }
): XLSX.WorkSheet {
    const { includeHeaders, freezeHeader, addFilters } = options;

    // Prepare data array
    const rows: any[][] = [];

    // Add headers
    if (includeHeaders) {
        const headers = columns.map(col => col.displayName);
        rows.push(headers);
    }

    // Add data rows
    for (const item of data) {
        const row = columns.map(col => {
            const value = item[col.logicalName];
            return formatValueForExcel(value, col);
        });
        rows.push(row);
    }

    // Create worksheet from array
    const worksheet = XLSX.utils.aoa_to_sheet(rows);

    // Apply header formatting
    if (includeHeaders) {
        applyHeaderFormatting(worksheet, columns.length);
    }

    // Freeze header row
    if (freezeHeader && includeHeaders) {
        worksheet["!freeze"] = { xSplit: 0, ySplit: 1 };
    }

    // Add auto-filter
    if (addFilters && includeHeaders) {
        const range = XLSX.utils.decode_range(worksheet["!ref"] || "A1");
        worksheet["!autofilter"] = { ref: XLSX.utils.encode_range(range) };
    }

    return worksheet;
}

/**
 * Format value for Excel export.
 */
function formatValueForExcel(value: any, column: IAttributeMetadata): any {
    if (value === null || value === undefined) {
        return "";
    }

    // Handle dates - return as Date object for Excel
    if (column.attributeType === AttributeType.DateTime) {
        if (value instanceof Date) {
            return value;
        }
        if (typeof value === "string") {
            const date = new Date(value);
            return isNaN(date.getTime()) ? value : date;
        }
    }

    // Handle numbers
    if (
        column.attributeType === AttributeType.Integer ||
        column.attributeType === AttributeType.Decimal ||
        column.attributeType === AttributeType.Double ||
        column.attributeType === AttributeType.Money
    ) {
        const num = Number(value);
        return isNaN(num) ? value : num;
    }

    // Handle booleans
    if (column.attributeType === AttributeType.Boolean) {
        return value === true || value === "true" || value === 1;
    }

    // Default: format as string
    return formatValue(value, column);
}

/**
 * Apply header formatting (bold, background color).
 */
function applyHeaderFormatting(worksheet: XLSX.WorkSheet, columnCount: number): void {
    const headerStyle = {
        font: { bold: true, color: { rgb: "FFFFFF" } },
        fill: { fgColor: { rgb: "4472C4" } },
        alignment: { horizontal: "center", vertical: "center" }
    };

    // Apply style to header row
    for (let col = 0; col < columnCount; col++) {
        const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
        if (worksheet[cellAddress]) {
            worksheet[cellAddress].s = headerStyle;
        }
    }
}

/**
 * Auto-size columns based on content.
 */
function applyAutoSizeColumns(
    worksheet: XLSX.WorkSheet,
    columns: IAttributeMetadata[],
    data: any[]
): void {
    const colWidths: number[] = [];

    // Calculate width for each column
    for (let i = 0; i < columns.length; i++) {
        const col = columns[i];
        let maxWidth = col.displayName.length;

        // Check data rows
        for (const item of data.slice(0, 100)) { // Sample first 100 rows
            const value = item[col.logicalName];
            const formatted = formatValue(value, col);
            const length = String(formatted).length;
            if (length > maxWidth) {
                maxWidth = length;
            }
        }

        // Set width with min/max constraints
        colWidths.push(Math.min(Math.max(maxWidth + 2, 10), 50));
    }

    worksheet["!cols"] = colWidths.map(w => ({ wch: w }));
}

/**
 * Create query details sheet.
 */
function createQueryDetailsSheet(details: {
    entityName: string;
    fetchXml?: string;
    executionDate: Date;
    recordCount: number;
    userName?: string;
}): XLSX.WorkSheet {
    const rows: any[][] = [
        ["Query Execution Details"],
        [],
        ["Entity", details.entityName],
        ["Execution Date", details.executionDate],
        ["Record Count", details.recordCount]
    ];

    if (details.userName) {
        rows.push(["User", details.userName]);
    }

    if (details.fetchXml) {
        rows.push([]);
        rows.push(["FetchXML Query"]);
        rows.push([details.fetchXml]);
    }

    const worksheet = XLSX.utils.aoa_to_sheet(rows);

    // Format title
    if (worksheet["A1"]) {
        worksheet["A1"].s = {
            font: { bold: true, sz: 14 },
            alignment: { horizontal: "left" }
        };
    }

    // Set column widths
    worksheet["!cols"] = [
        { wch: 20 },
        { wch: 50 }
    ];

    return worksheet;
}

/**
 * Export multiple sheets to Excel.
 */
export function exportMultipleSheets(
    sheets: Array<{
        name: string;
        data: any[];
        columns: IAttributeMetadata[];
    }>,
    filename: string
): void {
    const workbook = XLSX.utils.book_new();

    for (const sheet of sheets) {
        const dataSheet = createDataSheet(sheet.data, sheet.columns, {
            includeHeaders: true,
            freezeHeader: true,
            addFilters: true
        });

        applyAutoSizeColumns(dataSheet, sheet.columns, sheet.data);
        XLSX.utils.book_append_sheet(workbook, dataSheet, sheet.name);
    }

    XLSX.writeFile(workbook, `${filename}.xlsx`);
}

/**
 * Export with summary sheet.
 */
export function exportWithSummary(
    data: any[],
    columns: IAttributeMetadata[],
    summary: {
        totalRecords: number;
        aggregates?: Array<{ label: string; value: any }>;
    },
    filename: string
): void {
    const workbook = XLSX.utils.book_new();

    // Create summary sheet
    const summaryRows: any[][] = [
        ["Summary"],
        [],
        ["Total Records", summary.totalRecords]
    ];

    if (summary.aggregates) {
        summaryRows.push([]);
        summaryRows.push(["Aggregates"]);
        for (const agg of summary.aggregates) {
            summaryRows.push([agg.label, agg.value]);
        }
    }

    const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(workbook, summarySheet, "Summary");

    // Create data sheet
    const dataSheet = createDataSheet(data, columns, {
        includeHeaders: true,
        freezeHeader: true,
        addFilters: true
    });
    applyAutoSizeColumns(dataSheet, columns, data);
    XLSX.utils.book_append_sheet(workbook, dataSheet, "Data");

    XLSX.writeFile(workbook, `${filename}.xlsx`);
}

// Made with Bob