/**
 * Large Dataset Export Service
 * Handles export of large datasets with progress tracking and chunking.
 */

import { IAttributeMetadata } from "../types";
import { exportData, ExportFormat, IUnifiedExportOptions } from "./unifiedExportService";

/**
 * Export progress callback.
 */
export type ExportProgressCallback = (progress: {
    current: number;
    total: number;
    percentage: number;
    status: string;
}) => void;

/**
 * Export cancellation token.
 */
export interface IExportCancellationToken {
    cancelled: boolean;
}

/**
 * Large dataset export options.
 */
export interface ILargeDatasetExportOptions extends IUnifiedExportOptions {
    /**
     * Chunk size for processing.
     */
    chunkSize?: number;
    /**
     * Progress callback.
     */
    onProgress?: ExportProgressCallback;
    /**
     * Cancellation token.
     */
    cancellationToken?: IExportCancellationToken;
    /**
     * Maximum records to export (0 = no limit).
     */
    maxRecords?: number;
}

/**
 * Export large dataset with progress tracking.
 */
export async function exportLargeDataset(
    data: any[],
    columns: IAttributeMetadata[],
    options: ILargeDatasetExportOptions
): Promise<void> {
    const {
        chunkSize = 1000,
        onProgress,
        cancellationToken,
        maxRecords = 0
    } = options;

    // Determine actual data to export
    const dataToExport = maxRecords > 0 && maxRecords < data.length
        ? data.slice(0, maxRecords)
        : data;

    const totalRecords = dataToExport.length;

    // Check if chunking is needed
    if (totalRecords <= chunkSize) {
        // Small dataset, export directly
        if (onProgress) {
            onProgress({
                current: 0,
                total: totalRecords,
                percentage: 0,
                status: "Starting export..."
            });
        }

        exportData(dataToExport, columns, options);

        if (onProgress) {
            onProgress({
                current: totalRecords,
                total: totalRecords,
                percentage: 100,
                status: "Export complete"
            });
        }

        return;
    }

    // Large dataset, process in chunks
    await exportInChunks(dataToExport, columns, options, chunkSize, onProgress, cancellationToken);
}

/**
 * Export data in chunks with progress tracking.
 */
async function exportInChunks(
    data: any[],
    columns: IAttributeMetadata[],
    options: ILargeDatasetExportOptions,
    chunkSize: number,
    onProgress?: ExportProgressCallback,
    cancellationToken?: IExportCancellationToken
): Promise<void> {
    const totalRecords = data.length;
    const chunks = Math.ceil(totalRecords / chunkSize);

    // For formats that support streaming, we could implement true streaming
    // For now, we'll process in chunks and combine at the end
    const processedChunks: any[][] = [];

    for (let i = 0; i < chunks; i++) {
        // Check for cancellation
        if (cancellationToken?.cancelled) {
            if (onProgress) {
                onProgress({
                    current: i * chunkSize,
                    total: totalRecords,
                    percentage: Math.round((i * chunkSize / totalRecords) * 100),
                    status: "Export cancelled"
                });
            }
            throw new Error("Export cancelled by user");
        }

        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, totalRecords);
        const chunk = data.slice(start, end);

        // Report progress
        if (onProgress) {
            onProgress({
                current: end,
                total: totalRecords,
                percentage: Math.round((end / totalRecords) * 100),
                status: `Processing records ${start + 1} to ${end}...`
            });
        }

        processedChunks.push(chunk);

        // Allow UI to update
        await new Promise(resolve => setTimeout(resolve, 0));
    }

    // Combine chunks and export
    if (onProgress) {
        onProgress({
            current: totalRecords,
            total: totalRecords,
            percentage: 100,
            status: "Finalizing export..."
        });
    }

    const combinedData = processedChunks.flat();
    exportData(combinedData, columns, options);

    if (onProgress) {
        onProgress({
            current: totalRecords,
            total: totalRecords,
            percentage: 100,
            status: "Export complete"
        });
    }
}

/**
 * Estimate export time based on data size.
 */
export function estimateExportTime(
    recordCount: number,
    format: ExportFormat
): number {
    // Rough estimates in milliseconds
    const baseTimePerRecord = {
        [ExportFormat.Excel]: 2,
        [ExportFormat.CSV]: 0.5,
        [ExportFormat.TSV]: 0.5,
        [ExportFormat.JSON]: 1,
        [ExportFormat.JSONL]: 0.8,
        [ExportFormat.XML]: 1.5,
        [ExportFormat.FetchXML]: 0.1
    };

    const timePerRecord = baseTimePerRecord[format] || 1;
    return recordCount * timePerRecord;
}

/**
 * Check if dataset is considered large.
 */
export function isLargeDataset(recordCount: number): boolean {
    return recordCount > 5000;
}

/**
 * Get recommended chunk size based on format and record count.
 */
export function getRecommendedChunkSize(
    recordCount: number,
    format: ExportFormat
): number {
    if (recordCount <= 1000) {
        return recordCount;
    }

    // Larger chunks for simpler formats
    const chunkSizes = {
        [ExportFormat.Excel]: 500,
        [ExportFormat.CSV]: 2000,
        [ExportFormat.TSV]: 2000,
        [ExportFormat.JSON]: 1000,
        [ExportFormat.JSONL]: 1500,
        [ExportFormat.XML]: 800,
        [ExportFormat.FetchXML]: 1
    };

    return chunkSizes[format] || 1000;
}

/**
 * Create cancellation token.
 */
export function createCancellationToken(): IExportCancellationToken {
    return { cancelled: false };
}

/**
 * Cancel export using token.
 */
export function cancelExport(token: IExportCancellationToken): void {
    token.cancelled = true;
}

/**
 * Format export time for display.
 */
export function formatExportTime(milliseconds: number): string {
    if (milliseconds < 1000) {
        return "< 1 second";
    }

    const seconds = Math.ceil(milliseconds / 1000);
    
    if (seconds < 60) {
        return `${seconds} second${seconds !== 1 ? "s" : ""}`;
    }

    const minutes = Math.ceil(seconds / 60);
    return `${minutes} minute${minutes !== 1 ? "s" : ""}`;
}

/**
 * Validate large dataset export options.
 */
export function validateLargeDatasetOptions(
    options: ILargeDatasetExportOptions
): {
    valid: boolean;
    errors: string[];
    warnings: string[];
} {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!options.filename || options.filename.trim().length === 0) {
        errors.push("Filename is required");
    }

    if (!options.format) {
        errors.push("Export format is required");
    }

    if (options.chunkSize && options.chunkSize < 100) {
        warnings.push("Chunk size is very small, export may be slow");
    }

    if (options.chunkSize && options.chunkSize > 10000) {
        warnings.push("Chunk size is very large, may cause memory issues");
    }

    if (options.maxRecords && options.maxRecords < 0) {
        errors.push("Max records cannot be negative");
    }

    return {
        valid: errors.length === 0,
        errors,
        warnings
    };
}

// Made with Bob