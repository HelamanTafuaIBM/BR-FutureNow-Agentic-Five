import { downloadJson } from "./fileDownload";
import { IValidationResult } from "../types";
import { ISavedQuery, IQueryImportExportPayload } from "../types/savedQuery";

const SUPPORTED_VERSION = "1.0.0";

function isSavedQuery(candidate: unknown): candidate is ISavedQuery {
    if (!candidate || typeof candidate !== "object") {
        return false;
    }

    const value = candidate as Record<string, unknown>;
    return (
        typeof value.id === "string" &&
        typeof value.name === "string" &&
        typeof value.entityName === "string" &&
        typeof value.fetchXml === "string" &&
        typeof value.createdBy === "string" &&
        typeof value.modifiedBy === "string" &&
        typeof value.isPublic === "boolean" &&
        typeof value.isTemplate === "boolean" &&
        typeof value.query === "object" &&
        value.query !== null
    );
}

function normalizeSavedQuery(query: ISavedQuery): ISavedQuery {
    return {
        ...query,
        createdOn: query.createdOn instanceof Date ? query.createdOn : new Date(query.createdOn),
        modifiedOn: query.modifiedOn instanceof Date ? query.modifiedOn : new Date(query.modifiedOn)
    };
}

export function validateImportedQueries(payload: unknown): IValidationResult<IQueryImportExportPayload> {
    const errors: string[] = [];

    if (!payload || typeof payload !== "object") {
        errors.push("Import payload must be a JSON object.");
    }

    const value = (payload ?? {}) as Record<string, unknown>;
    const version = String(value.version ?? "");
    const exportedOn = String(value.exportedOn ?? "");
    const queries = Array.isArray(value.queries) ? value.queries : [];

    if (!version) {
        errors.push("Import payload version is required.");
    } else if (version !== SUPPORTED_VERSION) {
        errors.push(`Unsupported query export version "${version}". Expected "${SUPPORTED_VERSION}".`);
    }

    if (!exportedOn || Number.isNaN(new Date(exportedOn).getTime())) {
        errors.push("Import payload exportedOn must be a valid ISO date.");
    }

    if (!Array.isArray(value.queries) || queries.length === 0) {
        errors.push("Import payload must contain at least one saved query.");
    }

    queries.forEach((query, index) => {
        if (!isSavedQuery(query)) {
            errors.push(`Query at index ${index} is not a valid saved query.`);
        }
    });

    const normalizedQueries = queries.filter(isSavedQuery).map(normalizeSavedQuery);

    return {
        isValid: errors.length === 0,
        value: errors.length === 0
            ? {
                version,
                exportedOn,
                queries: normalizedQueries
            }
            : undefined,
        errors
    };
}

export function exportQueries(queries: ISavedQuery[], filename = "advanced-find-queries"): string {
    const payload: IQueryImportExportPayload = {
        version: SUPPORTED_VERSION,
        exportedOn: new Date().toISOString(),
        queries
    };

    const content = JSON.stringify(payload, null, 2);
    downloadJson(content, filename);
    return content;
}

export function serializeQueries(queries: ISavedQuery[]): string {
    return JSON.stringify({
        version: SUPPORTED_VERSION,
        exportedOn: new Date().toISOString(),
        queries
    } satisfies IQueryImportExportPayload, null, 2);
}

export function parseImportedQueries(content: string): IValidationResult<IQueryImportExportPayload> {
    try {
        const parsed = JSON.parse(content) as unknown;
        return validateImportedQueries(parsed);
    } catch (error) {
        return {
            isValid: false,
            errors: [error instanceof Error ? error.message : "Failed to parse imported query JSON."]
        };
    }
}

export async function importQueriesFromFile(file: File): Promise<IValidationResult<IQueryImportExportPayload>> {
    const content = await file.text();
    return parseImportedQueries(content);
}

// Made with Bob
