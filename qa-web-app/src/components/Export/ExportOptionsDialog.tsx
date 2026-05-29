/**
 * Export Options Dialog Component
 * Provides UI for configuring export options.
 */

import React, { useState, useEffect } from "react";
import {
    Dialog,
    DialogType,
    DialogFooter,
    PrimaryButton,
    DefaultButton,
    Dropdown,
    IDropdownOption,
    TextField,
    Checkbox,
    Stack,
    Label,
    MessageBar,
    MessageBarType,
    ProgressIndicator
} from "@fluentui/react";
import { IAttributeMetadata } from "../../types";
import {
    ExportFormat,
    getAvailableFormats,
    generateDefaultFilename,
    validateExportOptions,
    IUnifiedExportOptions
} from "../../services/unifiedExportService";
import {
    CSVDelimiter,
    getDelimiterDisplayName
} from "../../services/csvExportService";
import {
    isLargeDataset,
    estimateExportTime,
    formatExportTime,
    getRecommendedChunkSize
} from "../../services/largeDatasetExportService";

/**
 * Export options dialog props.
 */
export interface IExportOptionsDialogProps {
    /**
     * Whether dialog is visible.
     */
    isOpen: boolean;
    /**
     * Data to export.
     */
    data: any[];
    /**
     * Columns to export.
     */
    columns: IAttributeMetadata[];
    /**
     * Entity name.
     */
    entityName: string;
    /**
     * FetchXML query (optional).
     */
    fetchXml?: string;
    /**
     * Callback when export is confirmed.
     */
    onExport: (options: IUnifiedExportOptions) => void;
    /**
     * Callback when dialog is dismissed.
     */
    onDismiss: () => void;
}

/**
 * Export Options Dialog Component.
 */
export const ExportOptionsDialog: React.FC<IExportOptionsDialogProps> = ({
    isOpen,
    data,
    columns,
    entityName,
    fetchXml,
    onExport,
    onDismiss
}) => {
    const [format, setFormat] = useState<ExportFormat>(ExportFormat.Excel);
    const [filename, setFilename] = useState<string>("");
    const [includeHeaders, setIncludeHeaders] = useState<boolean>(true);
    const [prettyPrint, setPrettyPrint] = useState<boolean>(true);
    const [csvDelimiter, setCsvDelimiter] = useState<CSVDelimiter>(CSVDelimiter.Comma);
    const [includeMetadata, setIncludeMetadata] = useState<boolean>(false);
    const [includeQueryDetails, setIncludeQueryDetails] = useState<boolean>(false);
    const [autoSizeColumns, setAutoSizeColumns] = useState<boolean>(true);
    const [errors, setErrors] = useState<string[]>([]);

    // Update filename when format or entity changes
    useEffect(() => {
        if (entityName) {
            setFilename(generateDefaultFilename(entityName, format));
        }
    }, [format, entityName]);

    // Get format options
    const formatOptions: IDropdownOption[] = getAvailableFormats().map(f => ({
        key: f.value,
        text: f.label,
        data: f.description
    }));

    // Get delimiter options
    const delimiterOptions: IDropdownOption[] = [
        { key: CSVDelimiter.Comma, text: getDelimiterDisplayName(CSVDelimiter.Comma) },
        { key: CSVDelimiter.Semicolon, text: getDelimiterDisplayName(CSVDelimiter.Semicolon) },
        { key: CSVDelimiter.Tab, text: getDelimiterDisplayName(CSVDelimiter.Tab) },
        { key: CSVDelimiter.Pipe, text: getDelimiterDisplayName(CSVDelimiter.Pipe) }
    ];

    // Check if dataset is large
    const isLarge = isLargeDataset(data.length);
    const estimatedTime = estimateExportTime(data.length, format);

    // Handle export
    const handleExport = () => {
        const options: IUnifiedExportOptions = {
            format,
            filename,
            includeHeaders,
            prettyPrint,
            csvDelimiter,
            includeMetadata,
            entityName,
            fetchXml,
            includeQueryDetails,
            autoSizeColumns
        };

        const validation = validateExportOptions(options);
        if (!validation.valid) {
            setErrors(validation.errors);
            return;
        }

        setErrors([]);
        onExport(options);
    };

    // Show format-specific options
    const showHeadersOption = format === ExportFormat.Excel || 
                             format === ExportFormat.CSV || 
                             format === ExportFormat.TSV;
    
    const showPrettyPrintOption = format === ExportFormat.JSON || 
                                  format === ExportFormat.XML;
    
    const showDelimiterOption = format === ExportFormat.CSV;
    
    const showMetadataOption = format === ExportFormat.JSON || 
                               format === ExportFormat.XML;
    
    const showQueryDetailsOption = format === ExportFormat.Excel;
    
    const showAutoSizeOption = format === ExportFormat.Excel;

    return (
        <Dialog
            hidden={!isOpen}
            onDismiss={onDismiss}
            dialogContentProps={{
                type: DialogType.normal,
                title: "Export Options",
                subText: `Exporting ${data.length} record${data.length !== 1 ? "s" : ""}`
            }}
            modalProps={{
                isBlocking: true,
                styles: { main: { maxWidth: 500 } }
            }}
        >
            <Stack tokens={{ childrenGap: 15 }}>
                {/* Errors */}
                {errors.length > 0 && (
                    <MessageBar messageBarType={MessageBarType.error}>
                        {errors.map((error, index) => (
                            <div key={index}>{error}</div>
                        ))}
                    </MessageBar>
                )}

                {/* Large dataset warning */}
                {isLarge && (
                    <MessageBar messageBarType={MessageBarType.warning}>
                        Large dataset detected. Export may take {formatExportTime(estimatedTime)}.
                    </MessageBar>
                )}

                {/* Format selection */}
                <Dropdown
                    label="Export Format"
                    selectedKey={format}
                    options={formatOptions}
                    onChange={(_, option) => setFormat(option?.key as ExportFormat)}
                    required
                />

                {/* Filename */}
                <TextField
                    label="Filename"
                    value={filename}
                    onChange={(_, value) => setFilename(value || "")}
                    required
                    description="File extension will be added automatically"
                />

                {/* Headers option */}
                {showHeadersOption && (
                    <Checkbox
                        label="Include column headers"
                        checked={includeHeaders}
                        onChange={(_, checked) => setIncludeHeaders(checked || false)}
                    />
                )}

                {/* Pretty print option */}
                {showPrettyPrintOption && (
                    <Checkbox
                        label="Pretty print (formatted with indentation)"
                        checked={prettyPrint}
                        onChange={(_, checked) => setPrettyPrint(checked || false)}
                    />
                )}

                {/* CSV delimiter */}
                {showDelimiterOption && (
                    <Dropdown
                        label="Delimiter"
                        selectedKey={csvDelimiter}
                        options={delimiterOptions}
                        onChange={(_, option) => setCsvDelimiter(option?.key as CSVDelimiter)}
                    />
                )}

                {/* Metadata option */}
                {showMetadataOption && (
                    <Checkbox
                        label="Include metadata (entity name, export date, etc.)"
                        checked={includeMetadata}
                        onChange={(_, checked) => setIncludeMetadata(checked || false)}
                    />
                )}

                {/* Query details option */}
                {showQueryDetailsOption && (
                    <Checkbox
                        label="Include query details sheet"
                        checked={includeQueryDetails}
                        onChange={(_, checked) => setIncludeQueryDetails(checked || false)}
                    />
                )}

                {/* Auto-size columns option */}
                {showAutoSizeOption && (
                    <Checkbox
                        label="Auto-size columns"
                        checked={autoSizeColumns}
                        onChange={(_, checked) => setAutoSizeColumns(checked || false)}
                    />
                )}

                {/* Record count info */}
                <Label>
                    {data.length} record{data.length !== 1 ? "s" : ""} • {columns.length} column{columns.length !== 1 ? "s" : ""}
                </Label>
            </Stack>

            <DialogFooter>
                <PrimaryButton onClick={handleExport} text="Export" />
                <DefaultButton onClick={onDismiss} text="Cancel" />
            </DialogFooter>
        </Dialog>
    );
};

// Made with Bob