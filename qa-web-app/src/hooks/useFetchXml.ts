import * as React from "react";

import { IQueryDefinition } from "../types";
import { buildFetchXml, validateFetchXml } from "../services/fetchXmlBuilder";

export interface IUseFetchXmlResult {
    fetchXml: string;
    isValid: boolean;
    error: Error | null;
    generate: (query: IQueryDefinition | null) => string;
    copyToClipboard: () => Promise<void>;
    download: (fileName?: string) => void;
    clearError: () => void;
}

const downloadTextFile = (content: string, fileName: string): void => {
    if (typeof document === "undefined") {
        return;
    }

    const blob = new Blob([content], { type: "application/xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
};

/**
 * Generates and manages FetchXML preview content.
 */
export function useFetchXml(): IUseFetchXmlResult {
    const [fetchXml, setFetchXml] = React.useState<string>("");
    const [isValid, setIsValid] = React.useState<boolean>(false);
    const [error, setError] = React.useState<Error | null>(null);

    const generate = React.useCallback((query: IQueryDefinition | null): string => {
        if (!query) {
            setFetchXml("");
            setIsValid(false);
            return "";
        }

        try {
            const nextFetchXml = buildFetchXml(query);
            setFetchXml(nextFetchXml);
            setIsValid(validateFetchXml(nextFetchXml));
            setError(null);
            return nextFetchXml;
        } catch (generationError) {
            const nextError =
                generationError instanceof Error ? generationError : new Error("Failed to generate FetchXML.");
            setError(nextError);
            setIsValid(false);
            setFetchXml("");
            return "";
        }
    }, []);

    const copyToClipboard = React.useCallback(async (): Promise<void> => {
        try {
            if (!fetchXml || typeof navigator === "undefined" || !navigator.clipboard) {
                return;
            }

            await navigator.clipboard.writeText(fetchXml);
        } catch (clipboardError) {
            const nextError =
                clipboardError instanceof Error ? clipboardError : new Error("Failed to copy FetchXML.");
            setError(nextError);
            throw nextError;
        }
    }, [fetchXml]);

    const download = React.useCallback((fileName = "advanced-find-fetch.xml"): void => {
        if (!fetchXml) {
            return;
        }

        downloadTextFile(fetchXml, fileName);
    }, [fetchXml]);

    const clearError = React.useCallback(() => {
        setError(null);
    }, []);

    return {
        fetchXml,
        isValid,
        error,
        generate,
        copyToClipboard,
        download,
        clearError
    };
}

// Made with Bob