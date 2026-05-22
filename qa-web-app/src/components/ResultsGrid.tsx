import * as React from "react";
import {
    DetailsList,
    DetailsListLayoutMode,
    IColumn,
    Label,
    SelectionMode,
    ShimmeredDetailsList,
    Stack,
    Text,
    IconButton,
    Dropdown,
    IDropdownOption,
    CommandBar,
    ICommandBarItemProps,
    MessageBar,
    MessageBarType,
    TooltipHost,
    Spinner,
    SpinnerSize
} from "@fluentui/react";

import { IAttributeMetadata } from "../types";
import { formatValue, getTooltipText } from "../utils/dataFormatter";
import { exportData, ExportFormat, generateExportFilename } from "../utils/exporter";

export interface IResultsGridProps {
    /**
     * Data rows to display.
     */
    data: any[];
    /**
     * Column metadata for formatting and display.
     */
    columns: IAttributeMetadata[];
    /**
     * Loading state indicator.
     */
    loading: boolean;
    /**
     * Error message if query failed.
     */
    error?: string;
    /**
     * Entity name for export filename.
     */
    entityName?: string;
    /**
     * Total record count (may be more than current page).
     */
    totalCount?: number;
    /**
     * Callback when sort is requested.
     */
    onSort?: (column: string, direction: "asc" | "desc") => void;
    /**
     * Callback when page size changes.
     */
    onPageSizeChange?: (pageSize: number) => void;
    /**
     * Callback when page changes.
     */
    onPageChange?: (page: number) => void;
    /**
     * Callback to retry after error.
     */
    onRetry?: () => void;
    /**
     * Callback to clear results.
     */
    onClear?: () => void;
}

/**
 * Displays query results in a sortable, paginated grid with export capabilities.
 */
export const ResultsGrid: React.FC<IResultsGridProps> = ({
    data,
    columns,
    loading,
    error,
    entityName = "results",
    totalCount,
    onSort,
    onPageSizeChange,
    onPageChange,
    onRetry,
    onClear
}) => {
    const [sortState, setSortState] = React.useState<{ key: string; descending: boolean } | null>(null);
    const [currentPage, setCurrentPage] = React.useState(1);
    const [pageSize, setPageSize] = React.useState(50);
    const [isExporting, setIsExporting] = React.useState(false);

    // Calculate pagination
    const totalPages = Math.ceil((totalCount || data.length) / pageSize);
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = Math.min(startIndex + pageSize, data.length);
    const currentPageData = data.slice(startIndex, endIndex);

    // Page size options
    const pageSizeOptions: IDropdownOption[] = [
        { key: 25, text: "25" },
        { key: 50, text: "50" },
        { key: 100, text: "100" },
        { key: 200, text: "200" }
    ];

    // Handle page size change
    const handlePageSizeChange = React.useCallback((option?: IDropdownOption) => {
        if (option) {
            const newPageSize = option.key as number;
            setPageSize(newPageSize);
            setCurrentPage(1);
            onPageSizeChange?.(newPageSize);
        }
    }, [onPageSizeChange]);

    // Handle page navigation
    const handlePageChange = React.useCallback((newPage: number) => {
        setCurrentPage(newPage);
        onPageChange?.(newPage);
    }, [onPageChange]);

    // Handle export
    const handleExport = React.useCallback(async (format: ExportFormat) => {
        setIsExporting(true);
        try {
            const filename = generateExportFilename(entityName, format);
            exportData(data, columns, {
                format,
                filename,
                includeHeaders: true,
                exportAll: true
            });
        } catch (err) {
            console.error("Export failed:", err);
        } finally {
            setIsExporting(false);
        }
    }, [data, columns, entityName]);

    // Generate grid columns with formatting
    const gridColumns = React.useMemo<IColumn[]>(() => {
        return columns.map((column) => {
            const isSorted = sortState?.key === column.logicalName;
            const isSortedDescending = isSorted ? sortState?.descending ?? false : false;

            return {
                key: column.logicalName,
                name: column.displayName,
                fieldName: column.logicalName,
                minWidth: 120,
                maxWidth: 300,
                isResizable: true,
                isSorted,
                isSortedDescending,
                onColumnClick: () => {
                    const nextDescending = isSorted ? !isSortedDescending : false;
                    setSortState({ key: column.logicalName, descending: nextDescending });
                    onSort?.(column.logicalName, nextDescending ? "desc" : "asc");
                },
                onRender: (item: any) => {
                    const value = item[column.logicalName];
                    const formatted = formatValue(value, column);
                    const tooltip = getTooltipText(value, column);

                    if (tooltip) {
                        return (
                            <TooltipHost content={tooltip}>
                                <Text>{formatted}</Text>
                            </TooltipHost>
                        );
                    }

                    return <Text>{formatted}</Text>;
                }
            };
        });
    }, [columns, onSort, sortState]);

    // Command bar items
    const commandBarItems: ICommandBarItemProps[] = React.useMemo(() => {
        const items: ICommandBarItemProps[] = [];

        if (data.length > 0) {
            items.push({
                key: "export",
                text: "Export",
                iconProps: { iconName: "Download" },
                disabled: isExporting,
                subMenuProps: {
                    items: [
                        {
                            key: "csv",
                            text: "Export to CSV",
                            iconProps: { iconName: "ExcelDocument" },
                            onClick: () => {
                                handleExport(ExportFormat.CSV);
                            }
                        },
                        {
                            key: "excel",
                            text: "Export to Excel",
                            iconProps: { iconName: "ExcelDocument" },
                            onClick: () => {
                                handleExport(ExportFormat.Excel);
                            }
                        }
                    ]
                }
            });

            if (onClear) {
                items.push({
                    key: "clear",
                    text: "Clear Results",
                    iconProps: { iconName: "Clear" },
                    onClick: onClear
                });
            }
        }

        return items;
    }, [data.length, isExporting, handleExport, onClear]);

    // Render error state
    if (error) {
        return (
            <Stack
                tokens={{ childrenGap: 12, padding: 12 }}
                styles={{ root: { border: "1px solid #edebe9", borderRadius: 4 } }}
                aria-label="Results grid error"
            >
                <Label>Results</Label>
                <MessageBar
                    messageBarType={MessageBarType.error}
                    isMultiline={true}
                    actions={
                        onRetry ? (
                            <IconButton
                                iconProps={{ iconName: "Refresh" }}
                                title="Retry"
                                ariaLabel="Retry query"
                                onClick={onRetry}
                            />
                        ) : undefined
                    }
                >
                    <Text variant="medium" block>
                        <strong>Query Error:</strong> {error}
                    </Text>
                    <Text variant="small" block styles={{ root: { marginTop: 4 } }}>
                        Please check your query and try again.
                    </Text>
                </MessageBar>
            </Stack>
        );
    }

    // Render empty state
    if (!loading && data.length === 0) {
        return (
            <Stack
                tokens={{ childrenGap: 12, padding: 12 }}
                styles={{ root: { border: "1px solid #edebe9", borderRadius: 4 } }}
                aria-label="Results grid empty"
            >
                <Label>Results</Label>
                <Stack
                    horizontalAlign="center"
                    verticalAlign="center"
                    tokens={{ childrenGap: 8, padding: 24 }}
                >
                    <Text variant="large" styles={{ root: { color: "#605e5c" } }}>
                        No results to display
                    </Text>
                    <Text variant="medium" styles={{ root: { color: "#8a8886" } }}>
                        Run a query to see results here
                    </Text>
                </Stack>
            </Stack>
        );
    }

    return (
        <Stack
            tokens={{ childrenGap: 8, padding: 12 }}
            styles={{ root: { border: "1px solid #edebe9", borderRadius: 4 } }}
            aria-label="Results grid section"
        >
            <Stack horizontal horizontalAlign="space-between" verticalAlign="center">
                <Label>
                    Results {totalCount ? `(${totalCount.toLocaleString()} total)` : `(${data.length})`}
                </Label>
                {commandBarItems.length > 0 && (
                    <CommandBar
                        items={commandBarItems}
                        styles={{
                            root: { padding: 0, height: 32 }
                        }}
                    />
                )}
            </Stack>

            {isExporting && (
                <MessageBar messageBarType={MessageBarType.info}>
                    <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
                        <Spinner size={SpinnerSize.small} />
                        <Text>Exporting data...</Text>
                    </Stack>
                </MessageBar>
            )}

            {loading ? (
                <ShimmeredDetailsList
                    enableShimmer={true}
                    items={[]}
                    columns={gridColumns}
                    setKey="loading-results"
                    layoutMode={DetailsListLayoutMode.justified}
                    selectionMode={SelectionMode.none}
                    ariaLabel="Loading results"
                />
            ) : (
                <>
                    <DetailsList
                        items={currentPageData}
                        columns={gridColumns}
                        setKey="advanced-find-results"
                        layoutMode={DetailsListLayoutMode.justified}
                        selectionMode={SelectionMode.none}
                        isHeaderVisible={true}
                        ariaLabel={`Results grid showing ${currentPageData.length} of ${data.length} records`}
                    />

                    {/* Pagination Controls */}
                    {data.length > 25 && (
                        <Stack
                            horizontal
                            horizontalAlign="space-between"
                            verticalAlign="center"
                            tokens={{ padding: "8px 0" }}
                        >
                            <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
                                <Text variant="small">Page size:</Text>
                                <Dropdown
                                    selectedKey={pageSize}
                                    options={pageSizeOptions}
                                    onChange={(_, option) => handlePageSizeChange(option)}
                                    styles={{ dropdown: { width: 80 } }}
                                    ariaLabel="Select page size"
                                />
                            </Stack>

                            <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
                                <Text variant="small">
                                    {startIndex + 1}-{endIndex} of {data.length}
                                </Text>
                                <IconButton
                                    iconProps={{ iconName: "ChevronLeft" }}
                                    title="Previous page"
                                    ariaLabel="Previous page"
                                    disabled={currentPage === 1}
                                    onClick={() => handlePageChange(currentPage - 1)}
                                />
                                <Text variant="small">
                                    Page {currentPage} of {totalPages}
                                </Text>
                                <IconButton
                                    iconProps={{ iconName: "ChevronRight" }}
                                    title="Next page"
                                    ariaLabel="Next page"
                                    disabled={currentPage === totalPages}
                                    onClick={() => handlePageChange(currentPage + 1)}
                                />
                            </Stack>
                        </Stack>
                    )}
                </>
            )}
        </Stack>
    );
};

// Made with Bob