import * as React from "react";
import {
    DefaultButton,
    IconButton,
    Label,
    MessageBar,
    MessageBarType,
    Stack,
    Toggle,
    TooltipHost
} from "@fluentui/react";
import { copyToClipboard } from "../utils/clipboard";
import { downloadFetchXml, formatFileSize, estimateFileSize } from "../utils/fileDownload";
import { formatXml, minifyXml, validateXml } from "../utils/xmlFormatter";
import { validateFetchXml } from "../utils/fetchXmlValidator";

export interface IFetchXmlViewerProps {
    /**
     * FetchXML content to display.
     */
    fetchXml: string;
    /**
     * Entity name for filename generation.
     */
    entityName?: string;
    /**
     * Show line numbers (default: false).
     */
    showLineNumbers?: boolean;
    /**
     * Enable syntax highlighting (default: false for now, plain text).
     */
    enableSyntaxHighlighting?: boolean;
    /**
     * Callback when copy is successful.
     */
    onCopySuccess?: () => void;
    /**
     * Callback when download is triggered.
     */
    onDownloadSuccess?: () => void;
}

/**
 * Displays generated FetchXML with copy, download, and formatting features.
 * Includes validation display and format toggle.
 */
export const FetchXmlViewer: React.FC<IFetchXmlViewerProps> = ({
    fetchXml,
    entityName = "query",
    showLineNumbers = false,
    enableSyntaxHighlighting = false,
    onCopySuccess,
    onDownloadSuccess
}) => {
    const [isFormatted, setIsFormatted] = React.useState(true);
    const [copySuccess, setCopySuccess] = React.useState(false);
    const [copyError, setCopyError] = React.useState(false);
    const [validationError, setValidationError] = React.useState<string | null>(null);

    // Format or minify XML based on toggle
    const displayXml = React.useMemo(() => {
        if (!fetchXml) return "";
        try {
            return isFormatted ? formatXml(fetchXml) : minifyXml(fetchXml);
        } catch (error) {
            console.error("Error formatting XML:", error);
            return fetchXml;
        }
    }, [fetchXml, isFormatted]);

    // Validate XML on change
    React.useEffect(() => {
        if (!fetchXml) {
            setValidationError(null);
            return;
        }

        const isValidXml = validateXml(fetchXml);
        const isValidFetchXml = validateFetchXml(fetchXml);

        if (!isValidXml) {
            setValidationError("Invalid XML structure");
        } else if (!isValidFetchXml) {
            setValidationError("Invalid FetchXML format");
        } else {
            setValidationError(null);
        }
    }, [fetchXml]);

    // Reset copy success message after 3 seconds
    React.useEffect(() => {
        if (copySuccess) {
            const timer = setTimeout(() => setCopySuccess(false), 3000);
            return () => clearTimeout(timer);
        }
    }, [copySuccess]);

    // Reset copy error message after 3 seconds
    React.useEffect(() => {
        if (copyError) {
            const timer = setTimeout(() => setCopyError(false), 3000);
            return () => clearTimeout(timer);
        }
    }, [copyError]);

    const handleCopy = async () => {
        const success = await copyToClipboard(displayXml);
        if (success) {
            setCopySuccess(true);
            setCopyError(false);
            onCopySuccess?.();
        } else {
            setCopyError(true);
            setCopySuccess(false);
        }
    };

    const handleDownload = () => {
        try {
            downloadFetchXml(displayXml, entityName);
            onDownloadSuccess?.();
        } catch (error) {
            console.error("Error downloading FetchXML:", error);
        }
    };

    const handleFormatToggle = (_event: React.MouseEvent<HTMLElement>, checked?: boolean) => {
        setIsFormatted(checked ?? true);
    };

    const fileSize = estimateFileSize(displayXml);
    const fileSizeDisplay = formatFileSize(fileSize);

    // Add line numbers if enabled
    const displayContent = React.useMemo(() => {
        if (!showLineNumbers) return displayXml;

        const lines = displayXml.split("\n");
        const maxLineNumber = lines.length;
        const lineNumberWidth = String(maxLineNumber).length;

        return lines
            .map((line, index) => {
                const lineNumber = (index + 1).toString().padStart(lineNumberWidth, " ");
                return `${lineNumber} | ${line}`;
            })
            .join("\n");
    }, [displayXml, showLineNumbers]);

    const isEmpty = !fetchXml || fetchXml.trim() === "";

    return (
        <Stack
            tokens={{ childrenGap: 8, padding: 12 }}
            styles={{
                root: {
                    border: "1px solid #edebe9",
                    borderRadius: 4,
                    backgroundColor: "#faf9f8"
                }
            }}
            aria-label="FetchXML viewer section"
        >
            {/* Header with title and controls */}
            <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
                <Label>FetchXML Preview</Label>
                <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
                    <Toggle
                        label="Formatted"
                        inlineLabel
                        checked={isFormatted}
                        onChange={handleFormatToggle}
                        disabled={isEmpty}
                        styles={{ root: { marginBottom: 0 } }}
                    />
                    {!isEmpty && (
                        <span style={{ fontSize: 12, color: "#605e5c" }}>
                            {fileSizeDisplay}
                        </span>
                    )}
                </Stack>
            </Stack>

            {/* Validation messages */}
            {validationError && (
                <MessageBar messageBarType={MessageBarType.error} isMultiline={false}>
                    {validationError}
                </MessageBar>
            )}

            {copySuccess && (
                <MessageBar
                    messageBarType={MessageBarType.success}
                    isMultiline={false}
                    onDismiss={() => setCopySuccess(false)}
                >
                    FetchXML copied to clipboard
                </MessageBar>
            )}

            {copyError && (
                <MessageBar
                    messageBarType={MessageBarType.error}
                    isMultiline={false}
                    onDismiss={() => setCopyError(false)}
                >
                    Failed to copy to clipboard
                </MessageBar>
            )}

            {/* XML display area */}
            {isEmpty ? (
                <Stack
                    horizontalAlign="center"
                    verticalAlign="center"
                    styles={{
                        root: {
                            minHeight: 180,
                            backgroundColor: "#ffffff",
                            border: "1px solid #edebe9",
                            borderRadius: 2
                        }
                    }}
                >
                    <Label disabled>No FetchXML generated yet</Label>
                </Stack>
            ) : (
                <div
                    style={{
                        backgroundColor: "#ffffff",
                        border: "1px solid #edebe9",
                        borderRadius: 2,
                        padding: 12,
                        minHeight: 180,
                        maxHeight: 400,
                        overflow: "auto",
                        fontFamily: "Consolas, 'Courier New', monospace",
                        fontSize: 13,
                        lineHeight: 1.5,
                        whiteSpace: "pre",
                        color: "#000000"
                    }}
                    role="textbox"
                    aria-label="FetchXML content"
                    aria-readonly="true"
                >
                    {displayContent}
                </div>
            )}

            {/* Action buttons */}
            <Stack horizontal tokens={{ childrenGap: 8 }}>
                <TooltipHost content="Copy FetchXML to clipboard">
                    <DefaultButton
                        text="Copy"
                        iconProps={{ iconName: "Copy" }}
                        ariaLabel="Copy FetchXML to clipboard"
                        onClick={handleCopy}
                        disabled={isEmpty}
                    />
                </TooltipHost>
                <TooltipHost content="Download FetchXML as .xml file">
                    <DefaultButton
                        text="Download"
                        iconProps={{ iconName: "Download" }}
                        ariaLabel="Download FetchXML as file"
                        onClick={handleDownload}
                        disabled={isEmpty}
                    />
                </TooltipHost>
                {!isEmpty && !validationError && (
                    <Stack.Item grow>
                        <Stack horizontal horizontalAlign="end" verticalAlign="center">
                            <span style={{ fontSize: 12, color: "#107c10" }}>
                                ✓ Valid FetchXML
                            </span>
                        </Stack>
                    </Stack.Item>
                )}
            </Stack>
        </Stack>
    );
};

// Made with Bob