import * as React from "react";
import {
    DefaultButton,
    IconButton,
    Label,
    MessageBar,
    MessageBarType,
    PrimaryButton,
    Spinner,
    SpinnerSize,
    Stack,
    TooltipHost
} from "@fluentui/react";
import { IQueryDefinition, IEntityMetadata } from "../types";
import {
    queryExecutor,
    IQueryExecutionResult,
    QueryExecutionError,
    QueryErrorCode
} from "../services/queryExecutor";

export interface IQueryExecutorProps {
    /**
     * Query definition to execute.
     */
    query: IQueryDefinition;
    /**
     * Entity metadata for validation and transformation.
     */
    metadata: IEntityMetadata;
    /**
     * Callback when query execution starts.
     */
    onExecutionStart?: () => void;
    /**
     * Callback when query execution completes successfully.
     */
    onExecutionComplete?: (result: IQueryExecutionResult) => void;
    /**
     * Callback when query execution fails.
     */
    onExecutionError?: (error: QueryExecutionError) => void;
    /**
     * Disable the execute button.
     */
    disabled?: boolean;
    /**
     * Show execution statistics.
     */
    showStats?: boolean;
}

/**
 * Query executor component with run button and execution status.
 */
export const QueryExecutor: React.FC<IQueryExecutorProps> = ({
    query,
    metadata,
    onExecutionStart,
    onExecutionComplete,
    onExecutionError,
    disabled = false,
    showStats = true
}) => {
    const [isExecuting, setIsExecuting] = React.useState(false);
    const [result, setResult] = React.useState<IQueryExecutionResult | null>(null);
    const [error, setError] = React.useState<QueryExecutionError | null>(null);
    const [queryHash, setQueryHash] = React.useState<string | null>(null);

    // Handle keyboard shortcut (Ctrl+Enter)
    React.useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.ctrlKey && event.key === "Enter" && !disabled && !isExecuting) {
                handleExecute();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [disabled, isExecuting, query, metadata]);

    const handleExecute = async () => {
        setIsExecuting(true);
        setError(null);
        setResult(null);

        onExecutionStart?.();

        try {
            const executionResult = await queryExecutor.executeQuery(query, metadata, {
                enableCache: true,
                maxRetries: 2
            });

            setResult(executionResult);
            setQueryHash(executionResult.queryHash);
            onExecutionComplete?.(executionResult);
        } catch (err) {
            const executionError = err instanceof QueryExecutionError
                ? err
                : new QueryExecutionError(
                    "An unexpected error occurred",
                    QueryErrorCode.UnknownError,
                    err
                );

            setError(executionError);
            onExecutionError?.(executionError);
        } finally {
            setIsExecuting(false);
        }
    };

    const handleStop = () => {
        if (queryHash) {
            queryExecutor.cancelQuery(queryHash);
            setIsExecuting(false);
        }
    };

    const handleRetry = () => {
        setError(null);
        handleExecute();
    };

    const handleClearResults = () => {
        setResult(null);
        setError(null);
    };

    const getErrorMessage = (err: QueryExecutionError): string => {
        switch (err.code) {
            case QueryErrorCode.ValidationError:
                return `Query validation failed: ${err.message}`;
            case QueryErrorCode.NetworkError:
                return "Network error. Please check your connection and try again.";
            case QueryErrorCode.AuthenticationError:
                return "Authentication failed. Please sign in again.";
            case QueryErrorCode.AuthorizationError:
                return "You don't have permission to execute this query.";
            case QueryErrorCode.TimeoutError:
                return "Query execution timed out. Try simplifying your query.";
            case QueryErrorCode.RateLimitError:
                return "Rate limit exceeded. Please wait a moment and try again.";
            default:
                return err.message || "An error occurred while executing the query.";
        }
    };

    const getErrorSuggestion = (err: QueryExecutionError): string | null => {
        switch (err.code) {
            case QueryErrorCode.ValidationError:
                return "Check your query conditions and try again.";
            case QueryErrorCode.NetworkError:
                return "Verify your internet connection.";
            case QueryErrorCode.AuthorizationError:
                return "Contact your administrator to request access.";
            case QueryErrorCode.TimeoutError:
                return "Try reducing the number of conditions or records.";
            case QueryErrorCode.RateLimitError:
                return "Wait a few seconds before retrying.";
            default:
                return null;
        }
    };

    const formatExecutionTime = (ms: number): string => {
        if (ms < 1000) {
            return `${ms}ms`;
        }
        return `${(ms / 1000).toFixed(2)}s`;
    };

    return (
        <Stack tokens={{ childrenGap: 12 }}>
            {/* Execution Controls */}
            <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
                {!isExecuting ? (
                    <TooltipHost content="Execute query (Ctrl+Enter)">
                        <PrimaryButton
                            text="Run Query"
                            iconProps={{ iconName: "Play" }}
                            onClick={handleExecute}
                            disabled={disabled}
                            ariaLabel="Execute query"
                        />
                    </TooltipHost>
                ) : (
                    <TooltipHost content="Stop query execution">
                        <DefaultButton
                            text="Stop"
                            iconProps={{ iconName: "Stop" }}
                            onClick={handleStop}
                            ariaLabel="Stop query execution"
                        />
                    </TooltipHost>
                )}

                {result && !isExecuting && (
                    <>
                        <TooltipHost content="Refresh results">
                            <IconButton
                                iconProps={{ iconName: "Refresh" }}
                                onClick={handleExecute}
                                ariaLabel="Refresh query results"
                            />
                        </TooltipHost>
                        <TooltipHost content="Clear results">
                            <IconButton
                                iconProps={{ iconName: "Clear" }}
                                onClick={handleClearResults}
                                ariaLabel="Clear query results"
                            />
                        </TooltipHost>
                    </>
                )}

                {isExecuting && (
                    <Stack horizontal tokens={{ childrenGap: 8 }} verticalAlign="center">
                        <Spinner size={SpinnerSize.small} />
                        <Label>Executing query...</Label>
                    </Stack>
                )}
            </Stack>

            {/* Execution Statistics */}
            {showStats && result && !isExecuting && (
                <Stack
                    horizontal
                    tokens={{ childrenGap: 16 }}
                    styles={{
                        root: {
                            padding: 8,
                            backgroundColor: "#f3f2f1",
                            borderRadius: 4
                        }
                    }}
                >
                    <Stack.Item>
                        <Label>Records: {result.totalCount.toLocaleString()}</Label>
                    </Stack.Item>
                    <Stack.Item>
                        <Label>Time: {formatExecutionTime(result.executionTime)}</Label>
                    </Stack.Item>
                    {result.executionTime > 5000 && (
                        <Stack.Item>
                            <TooltipHost content="Query took longer than 5 seconds. Consider adding more specific filters.">
                                <Label styles={{ root: { color: "#a4262c" } }}>
                                    ⚠️ Slow query
                                </Label>
                            </TooltipHost>
                        </Stack.Item>
                    )}
                </Stack>
            )}

            {/* Error Display */}
            {error && !isExecuting && (
                <MessageBar
                    messageBarType={MessageBarType.error}
                    isMultiline={true}
                    onDismiss={() => setError(null)}
                    actions={
                        <DefaultButton
                            text="Retry"
                            onClick={handleRetry}
                            iconProps={{ iconName: "Refresh" }}
                        />
                    }
                >
                    <strong>{getErrorMessage(error)}</strong>
                    {getErrorSuggestion(error) && (
                        <div style={{ marginTop: 4 }}>
                            {getErrorSuggestion(error)}
                        </div>
                    )}
                </MessageBar>
            )}

            {/* Success Message */}
            {result && !error && !isExecuting && (
                <MessageBar
                    messageBarType={MessageBarType.success}
                    isMultiline={false}
                    onDismiss={handleClearResults}
                >
                    Query executed successfully. {result.totalCount} record(s) returned.
                </MessageBar>
            )}
        </Stack>
    );
};

// Made with Bob