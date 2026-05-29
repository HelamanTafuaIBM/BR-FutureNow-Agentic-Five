/**
 * Unified Export Service
 * Coordinates all export formats and provides a single interface for exporting data.
 */

import { IAttributeMetadata } from "../types";
import { exportToExcel, IExcelExportOptions, exportWithSummary } from "./excelExportService";
import { exportToCSV, ICSVExportOptions, CSVDelimiter } from "./csvExportService";
import { exportToJSON, IJSONExportOptions, exportToJSONL } from "./jsonExportService";
import { exportToXML, IXMLExportOptions, exportWithXSD } from "./xmlExportService";
import { downloadFetchXml } from "../utils/fileDownload";

/**
 * Supported export formats.
 */
export enum ExportFormat {
    Excel = "xlsx",
    CSV = "csv",
    TSV = "tsv",
    JSON = "json",
    JSONL = "jsonl",
    XML = "xml",
    FetchXML = "fetchxml"
}

/**
 * Unified export options.
 */
export interface IUnifiedExportOptions {
    /**
     * Export format.
     */
    format: ExportFormat;
    /**
     * Filename (without extension).
     */
    filename: string;
    /**
     * Include headers (for CSV/Excel).
     */
    includeHeaders?: boolean;
    /**
     * Pretty print (for JSON/XML).
     */
    prettyPrint?: boolean;
    /**
     * CSV delimiter.
     */
    csvDelimiter?: CSVDelimiter;
    /**
     * Include metadata.
     */
    includeMetadata?: boolean;
    /**
     * Entity name (for metadata).
     */
    entityName?: string;
    /**
     * FetchXML query (for FetchXML export or metadata).
     */
    fetchXml?: string;
    /**
     * Include query details sheet (Excel only).
     */
    includeQueryDetails?: boolean;
    /**
     * Auto-size columns (Excel only).
     */
    autoSizeColumns?: boolean;
}

/**
 * Export data in the specified format.
 */
export function exportData(
    data: any[],
    columns: IAttributeMetadata[],
    options: IUnifiedExportOptions
): void {
    const { format, filename } = options;

    switch (format) {
        case ExportFormat.Excel:
            exportToExcelFormat(data, columns, options);
            break;
        case ExportFormat.CSV:
            exportToCSVFormat(data, columns, options);
            break;
        case ExportFormat.TSV:
            exportToTSVFormat(data, columns, options);
            break;
        case ExportFormat.JSON:
            exportToJSONFormat(data, columns, options);
            break;
        case ExportFormat.JSONL:
            exportToJSONLFormat(data, columns, options);
            break;
        case ExportFormat.XML:
            exportToXMLFormat(data, columns, options);
            break;
        case ExportFormat.FetchXML:
            exportFetchXMLFormat(options);
            break;
        default:
            throw new Error(`Unsupported export format: ${format}`);
    }
}

/**
 * Export to Excel format.
 */
function exportToExcelFormat(
    data: any[],
    columns: IAttributeMetadata[],
    options: IUnifiedExportOptions
): void {
    const excelOptions: IExcelExportOptions = {
        filename: options.filename,
        includeHeaders: options.includeHeaders ?? true,
        freezeHeader: true,
        autoSizeColumns: options.autoSizeColumns ?? true,
        addFilters: true,
        includeQueryDetails: options.includeQueryDetails ?? false
    };

    if (options.includeQueryDetails && options.entityName) {
        excelOptions.queryDetails = {
            entityName: options.entityName,
            fetchXml: options.fetchXml,
            executionDate: new Date(),
            recordCount: data.length
        };
    }

    exportToExcel(data, columns, excelOptions);
}

/**
 * Export to CSV format.
 */
function exportToCSVFormat(
    data: any[],
    columns: IAttributeMetadata[],
    options: IUnifiedExportOptions
): void {
    const csvOptions: ICSVExportOptions = {
        filename: options.filename,
        delimiter: options.csvDelimiter ?? CSVDelimiter.Comma,
        includeHeaders: options.includeHeaders ?? true,
        includeBOM: true
    };

    exportToCSV(data, columns, csvOptions);
}

/**
 * Export to TSV format.
 */
function exportToTSVFormat(
    data: any[],
    columns: IAttributeMetadata[],
    options: IUnifiedExportOptions
): void {
    const csvOptions: ICSVExportOptions = {
        filename: options.filename,
        delimiter: CSVDelimiter.Tab,
        includeHeaders: options.includeHeaders ?? true,
        includeBOM: true
    };

    exportToCSV(data, columns, csvOptions);
}

/**
 * Export to JSON format.
 */
function exportToJSONFormat(
    data: any[],
    columns: IAttributeMetadata[],
    options: IUnifiedExportOptions
): void {
    const jsonOptions: IJSONExportOptions = {
        filename: options.filename,
        prettyPrint: options.prettyPrint ?? true,
        includeMetadata: options.includeMetadata ?? false
    };

    if (options.includeMetadata && options.entityName) {
        jsonOptions.metadata = {
            entityName: options.entityName,
            exportDate: new Date(),
            recordCount: data.length,
            columns: columns.map(c => c.logicalName)
        };
    }

    exportToJSON(data, columns, jsonOptions);
}

/**
 * Export to JSONL format.
 */
function exportToJSONLFormat(
    data: any[],
    columns: IAttributeMetadata[],
    options: IUnifiedExportOptions
): void {
    exportToJSONL(data, columns, options.filename);
}

/**
 * Export to XML format.
 */
function exportToXMLFormat(
    data: any[],
    columns: IAttributeMetadata[],
    options: IUnifiedExportOptions
): void {
    const xmlOptions: IXMLExportOptions = {
        filename: options.filename,
        prettyPrint: options.prettyPrint ?? true,
        includeDeclaration: true,
        rootElement: options.entityName ? `${options.entityName}Records` : "Records",
        recordElement: options.entityName || "Record"
    };

    exportToXML(data, columns, xmlOptions);
}

/**
 * Export FetchXML query.
 */
function exportFetchXMLFormat(options: IUnifiedExportOptions): void {
    if (!options.fetchXml) {
        throw new Error("FetchXML is required for FetchXML export");
    }

    if (!options.entityName) {
        throw new Error("Entity name is required for FetchXML export");
    }

    downloadFetchXml(options.fetchXml, options.entityName);
}

/**
 * Get file extension for format.
 */
export function getFileExtension(format: ExportFormat): string {
    switch (format) {
        case ExportFormat.Excel:
            return "xlsx";
        case ExportFormat.CSV:
            return "csv";
        case ExportFormat.TSV:
            return "tsv";
        case ExportFormat.JSON:
            return "json";
        case ExportFormat.JSONL:
            return "jsonl";
        case ExportFormat.XML:
            return "xml";
        case ExportFormat.FetchXML:
            return "xml";
        default:
            return "txt";
    }
}

/**
 * Get format display name.
 */
export function getFormatDisplayName(format: ExportFormat): string {
    switch (format) {
        case ExportFormat.Excel:
            return "Excel (XLSX)";
        case ExportFormat.CSV:
            return "CSV (Comma-Separated)";
        case ExportFormat.TSV:
            return "TSV (Tab-Separated)";
        case ExportFormat.JSON:
            return "JSON";
        case ExportFormat.JSONL:
            return "JSON Lines";
        case ExportFormat.XML:
            return "XML";
        case ExportFormat.FetchXML:
            return "FetchXML Query";
        default:
            return "Unknown";
    }
}

/**
 * Get all available export formats.
 */
export function getAvailableFormats(): Array<{
    value: ExportFormat;
    label: string;
    description: string;
}> {
    return [
        {
            value: ExportFormat.Excel,
            label: "Excel (XLSX)",
            description: "Formatted Excel workbook with headers and styling"
        },
        {
            value: ExportFormat.CSV,
            label: "CSV",
            description: "Comma-separated values, compatible with most applications"
        },
        {
            value: ExportFormat.TSV,
            label: "TSV",
            description: "Tab-separated values, useful for Excel import"
        },
        {
            value: ExportFormat.JSON,
            label: "JSON",
            description: "JavaScript Object Notation, structured data format"
        },
        {
            value: ExportFormat.JSONL,
            label: "JSON Lines",
            description: "Newline-delimited JSON, one record per line"
        },
        {
            value: ExportFormat.XML,
            label: "XML",
            description: "Extensible Markup Language with optional schema"
        },
        {
            value: ExportFormat.FetchXML,
            label: "FetchXML",
            description: "Export the FetchXML query definition"
        }
    ];
}

/**
 * Validate export options.
 */
export function validateExportOptions(options: IUnifiedExportOptions): {
    valid: boolean;
    errors: string[];
} {
    const errors: string[] = [];

    if (!options.filename || options.filename.trim().length === 0) {
        errors.push("Filename is required");
    }

    if (!options.format) {
        errors.push("Export format is required");
    }

    if (options.format === ExportFormat.FetchXML && !options.fetchXml) {
        errors.push("FetchXML is required for FetchXML export");
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

/**
 * Generate default filename based on entity and date.
 */
export function generateDefaultFilename(
    entityName: string,
    format: ExportFormat
): string {
    const date = new Date();
    const dateStr = date.toISOString().split("T")[0].replace(/-/g, "");
    const timeStr = date.toTimeString().split(" ")[0].replace(/:/g, "");
    
    const formatSuffix = format === ExportFormat.FetchXML ? "query" : "export";
    
    return `${entityName}_${formatSuffix}_${dateStr}_${timeStr}`;
}

// Made with Bob