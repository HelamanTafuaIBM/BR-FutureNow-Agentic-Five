/**
 * File download utilities for triggering browser downloads.
 * Supports various file types with proper MIME types and encoding.
 */

/**
 * Download options for file generation.
 */
export interface IDownloadOptions {
    /**
     * Filename (without extension).
     */
    filename: string;
    /**
     * File extension (e.g., 'xml', 'json', 'txt').
     */
    extension: string;
    /**
     * MIME type for the file.
     */
    mimeType: string;
    /**
     * Character encoding (default: UTF-8).
     */
    encoding?: string;
}

/**
 * Trigger browser download of text content.
 */
export function downloadTextFile(
    content: string,
    options: IDownloadOptions
): void {
    const {
        filename,
        extension,
        mimeType,
        encoding = "utf-8"
    } = options;

    // Create blob with proper encoding
    const blob = new Blob([content], {
        type: `${mimeType};charset=${encoding}`
    });

    // Generate full filename
    const fullFilename = `${filename}.${extension}`;

    // Trigger download
    triggerDownload(blob, fullFilename);
}

/**
 * Download FetchXML as .xml file.
 */
export function downloadFetchXml(
    fetchXml: string,
    entityName: string
): void {
    const filename = generateFetchXmlFilename(entityName);

    downloadTextFile(fetchXml, {
        filename,
        extension: "xml",
        mimeType: "application/xml"
    });
}

/**
 * Download JSON content as .json file.
 */
export function downloadJson(
    jsonContent: string,
    filename: string
): void {
    downloadTextFile(jsonContent, {
        filename,
        extension: "json",
        mimeType: "application/json"
    });
}

/**
 * Generate filename for FetchXML download.
 * Format: entityname_query_YYYYMMDD_HHMMSS.xml
 */
export function generateFetchXmlFilename(entityName: string): string {
    const date = new Date();
    const dateStr = formatDate(date);
    const timeStr = formatTime(date);

    return `${entityName}_query_${dateStr}_${timeStr}`;
}

/**
 * Format date as YYYYMMDD.
 */
function formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}${month}${day}`;
}

/**
 * Format time as HHMMSS.
 */
function formatTime(date: Date): string {
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");

    return `${hours}${minutes}${seconds}`;
}

/**
 * Trigger browser download using blob URL.
 */
function triggerDownload(blob: Blob, filename: string): void {
    // Create object URL
    const url = URL.createObjectURL(blob);

    // Create temporary link element
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";

    // Append to body, click, and cleanup
    document.body.appendChild(link);
    link.click();

    // Cleanup after a short delay to ensure download starts
    setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, 100);
}

/**
 * Check if download is supported in current browser.
 */
export function isDownloadSupported(): boolean {
    try {
        return !!(
            typeof Blob !== "undefined" &&
            typeof URL !== "undefined" &&
            typeof URL.createObjectURL === "function" &&
            typeof document.createElement === "function"
        );
    } catch {
        return false;
    }
}

/**
 * Estimate file size in bytes.
 */
export function estimateFileSize(content: string): number {
    // UTF-8 encoding: most characters are 1 byte, some are 2-4 bytes
    // Use a simple approximation
    return new Blob([content]).size;
}

/**
 * Format file size for display (e.g., "1.5 KB", "2.3 MB").
 */
export function formatFileSize(bytes: number): string {
    if (bytes === 0) return "0 Bytes";

    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

// Made with Bob