import * as React from "react";
import { MessageBar, MessageBarType, PrimaryButton, Stack, Text } from "@fluentui/react";

interface IErrorBoundaryProps {
    children: React.ReactNode;
    fallback?: React.ReactNode;
}

interface IErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
    errorInfo: React.ErrorInfo | null;
}

/**
 * Error Boundary component to catch and handle React errors gracefully
 * Prevents the entire app from crashing when a component throws an error
 */
export class ErrorBoundary extends React.Component<IErrorBoundaryProps, IErrorBoundaryState> {
    constructor(props: IErrorBoundaryProps) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null
        };
    }

    static getDerivedStateFromError(error: Error): Partial<IErrorBoundaryState> {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
        console.error("[ErrorBoundary] Caught error:", error);
        console.error("[ErrorBoundary] Error info:", errorInfo);
        
        this.setState({
            error,
            errorInfo
        });
    }

    handleReset = (): void => {
        this.setState({
            hasError: false,
            error: null,
            errorInfo: null
        });
    };

    render(): React.ReactNode {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return (
                <Stack tokens={{ childrenGap: 16 }} styles={{ root: { padding: 20 } }}>
                    <MessageBar
                        messageBarType={MessageBarType.error}
                        isMultiline={true}
                    >
                        <Text variant="large" block>
                            Something went wrong
                        </Text>
                        <Text block styles={{ root: { marginTop: 8 } }}>
                            {this.state.error?.message || "An unexpected error occurred"}
                        </Text>
                    </MessageBar>

                    {this.state.errorInfo && (
                        <details style={{ whiteSpace: "pre-wrap", fontSize: "12px" }}>
                            <summary>Error Details (for developers)</summary>
                            <pre style={{ marginTop: 8, padding: 8, background: "#f3f2f1", overflow: "auto" }}>
                                {this.state.error?.stack}
                                {"\n\n"}
                                {this.state.errorInfo.componentStack}
                            </pre>
                        </details>
                    )}

                    <PrimaryButton
                        text="Try Again"
                        onClick={this.handleReset}
                        styles={{ root: { maxWidth: 200 } }}
                    />
                </Stack>
            );
        }

        return this.props.children;
    }
}

// Made with Bob
