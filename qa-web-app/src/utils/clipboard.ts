/**
 * Clipboard utilities for copying text to clipboard.
 * Provides modern Clipboard API with fallback for older browsers.
 */

/**
 * Copy text to clipboard using modern Clipboard API.
 * Falls back to legacy execCommand if Clipboard API is not available.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
    try {
        // Try modern Clipboard API first
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return true;
        }

        // Fallback to legacy method
        return copyToClipboardLegacy(text);
    } catch (error) {
        console.error("Failed to copy to clipboard:", error);
        return false;
    }
}

/**
 * Legacy clipboard copy using execCommand.
 * Used as fallback for older browsers or non-secure contexts.
 */
function copyToClipboardLegacy(text: string): boolean {
    try {
        // Create temporary textarea
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        textarea.style.top = "-9999px";
        textarea.setAttribute("readonly", "");

        document.body.appendChild(textarea);

        // Select and copy
        textarea.select();
        textarea.setSelectionRange(0, text.length);

        const success = document.execCommand("copy");

        // Cleanup
        document.body.removeChild(textarea);

        return success;
    } catch (error) {
        console.error("Legacy clipboard copy failed:", error);
        return false;
    }
}

/**
 * Check if clipboard API is available.
 */
export function isClipboardAvailable(): boolean {
    return !!(navigator.clipboard && window.isSecureContext) || 
           document.queryCommandSupported?.("copy") === true;
}

/**
 * Read text from clipboard (requires user permission).
 */
export async function readFromClipboard(): Promise<string | null> {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            return await navigator.clipboard.readText();
        }
        return null;
    } catch (error) {
        console.error("Failed to read from clipboard:", error);
        return null;
    }
}

// Made with Bob