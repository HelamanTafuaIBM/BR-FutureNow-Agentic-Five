/**
 * Query execution service with caching, error handling, and performance optimizations.
 */

import { IQueryDefinition, IEntityMetadata, IValidationResult } from "../types";
import { buildFetchXml } from "./fetchXmlBuilder";
import { dataverseService } from "./dataverseService";
import { validateQueryDefinitionAgainstEntity } from "../utils/queryValidator";
import { transformResults } from "../utils/resultTransformer";

/**
 * Query execution result with metadata.
 */
export interface IQueryExecutionResult {
    /**
     * Transformed result records.
     */
    records: Record<string, unknown>[];
    /**
     * Total record count.
     */
    totalCount: number;
    /**
     * Execution time in milliseconds.
     */
    executionTime: number;
    /**
     * Generated FetchXML.
     */
    fetchXml: string;
    /**
     * Indicates if more pages are available.
     */
    hasMorePages: boolean;
    /**
     * Query hash for caching.
     */
    queryHash: string;
}

/**
 * Query execution error with details.
 */
export class QueryExecutionError extends Error {
    constructor(
        message: string,
        public readonly code: QueryErrorCode,
        public readonly details?: unknown
    ) {
        super(message);
        this.name = "QueryExecutionError";
    }
}

/**
 * Error codes for query execution failures.
 */
export enum QueryErrorCode {
    ValidationError = "VALIDATION_ERROR",
    NetworkError = "NETWORK_ERROR",
    AuthenticationError = "AUTHENTICATION_ERROR",
    AuthorizationError = "AUTHORIZATION_ERROR",
    DataverseError = "DATAVERSE_ERROR",
    TimeoutError = "TIMEOUT_ERROR",
    RateLimitError = "RATE_LIMIT_ERROR",
    UnknownError = "UNKNOWN_ERROR"
}

/**
 * Query execution options.
 */
export interface IQueryExecutionOptions {
    /**
     * Enable result caching.
     */
    enableCache?: boolean;
    /**
     * Request timeout in milliseconds.
     */
    timeout?: number;
    /**
     * Maximum retry attempts for transient failures.
     */
    maxRetries?: number;
    /**
     * Abort signal for cancellation.
     */
    signal?: AbortSignal;
}

/**
 * Cached query result.
 */
interface ICachedResult {
    result: IQueryExecutionResult;
    timestamp: number;
    ttl: number;
}

/**
 * Query executor service with caching and error handling.
 */
export class QueryExecutor {
    private resultCache = new Map<string, ICachedResult>();
    private readonly defaultCacheTtl = 5 * 60 * 1000; // 5 minutes
    private readonly defaultTimeout = 30000; // 30 seconds
    private readonly defaultMaxRetries = 2;
    private activeRequests = new Map<string, AbortController>();

    /**
     * Execute a query and return transformed results.
     */
    public async executeQuery(
        query: IQueryDefinition,
        metadata: IEntityMetadata,
        options: IQueryExecutionOptions = {}
    ): Promise<IQueryExecutionResult> {
        const startTime = Date.now();
        const queryHash = this.hashQuery(query);

        // Check cache
        if (options.enableCache !== false) {
            const cached = this.getCachedResult(queryHash);
            if (cached) {
                return cached;
            }
        }

        // Cancel any existing request for this query
        this.cancelRequest(queryHash);

        // Create abort controller
        const controller = new AbortController();
        this.activeRequests.set(queryHash, controller);

        try {
            // Validate query
            const validation = this.validateQuery(query, metadata);
            if (!validation.isValid) {
                throw new QueryExecutionError(
                    `Query validation failed: ${validation.errors.join(", ")}`,
                    QueryErrorCode.ValidationError,
                    validation.errors
                );
            }

            // Generate FetchXML
            const fetchXml = buildFetchXml(query);

            // Execute with retry logic
            const rawRecords = await this.executeWithRetry(
                () => dataverseService.executeQuery(query),
                options.maxRetries ?? this.defaultMaxRetries,
                controller.signal
            );

            // Transform results
            const records = transformResults(rawRecords, metadata);

            const executionTime = Date.now() - startTime;

            const result: IQueryExecutionResult = {
                records,
                totalCount: records.length,
                executionTime,
                fetchXml,
                hasMorePages: false, // Dataverse service handles pagination automatically
                queryHash
            };

            // Cache result
            if (options.enableCache !== false) {
                this.cacheResult(queryHash, result);
            }

            return result;
        } catch (error) {
            throw this.handleError(error);
        } finally {
            this.activeRequests.delete(queryHash);
        }
    }

    /**
     * Cancel an in-flight query execution.
     */
    public cancelQuery(queryHash: string): void {
        this.cancelRequest(queryHash);
    }

    /**
     * Clear the result cache.
     */
    public clearCache(): void {
        this.resultCache.clear();
    }

    /**
     * Clear expired cache entries.
     */
    public clearExpiredCache(): void {
        const now = Date.now();
        const expiredKeys: string[] = [];

        this.resultCache.forEach((cached, key) => {
            if (now - cached.timestamp > cached.ttl) {
                expiredKeys.push(key);
            }
        });

        expiredKeys.forEach(key => this.resultCache.delete(key));
    }

    /**
     * Get cache statistics.
     */
    public getCacheStats(): { size: number; hitRate: number } {
        return {
            size: this.resultCache.size,
            hitRate: 0 // TODO: Track hit rate
        };
    }

    private validateQuery(
        query: IQueryDefinition,
        metadata: IEntityMetadata
    ): IValidationResult<IQueryDefinition> {
        return validateQueryDefinitionAgainstEntity(query, metadata);
    }

    private async executeWithRetry<T>(
        operation: () => Promise<T>,
        maxRetries: number,
        signal?: AbortSignal
    ): Promise<T> {
        let lastError: Error | null = null;
        let attempt = 0;

        while (attempt <= maxRetries) {
            if (signal?.aborted) {
                throw new QueryExecutionError(
                    "Query execution was cancelled",
                    QueryErrorCode.UnknownError
                );
            }

            try {
                return await operation();
            } catch (error) {
                lastError = error as Error;
                attempt++;

                // Don't retry on validation or authorization errors
                if (this.isNonRetryableError(error)) {
                    throw error;
                }

                // Wait before retry (exponential backoff)
                if (attempt <= maxRetries) {
                    await this.delay(Math.pow(2, attempt) * 1000);
                }
            }
        }

        throw lastError || new Error("Query execution failed after retries");
    }

    private isNonRetryableError(error: unknown): boolean {
        if (error instanceof QueryExecutionError) {
            return [
                QueryErrorCode.ValidationError,
                QueryErrorCode.AuthorizationError
            ].includes(error.code);
        }
        return false;
    }

    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    private handleError(error: unknown): QueryExecutionError {
        if (error instanceof QueryExecutionError) {
            return error;
        }

        if (error instanceof Error) {
            // Check for specific error patterns
            const message = error.message.toLowerCase();

            if (message.includes("network") || message.includes("fetch")) {
                return new QueryExecutionError(
                    "Network error occurred during query execution",
                    QueryErrorCode.NetworkError,
                    error
                );
            }

            if (message.includes("timeout")) {
                return new QueryExecutionError(
                    "Query execution timed out",
                    QueryErrorCode.TimeoutError,
                    error
                );
            }

            if (message.includes("unauthorized") || message.includes("401")) {
                return new QueryExecutionError(
                    "Authentication failed",
                    QueryErrorCode.AuthenticationError,
                    error
                );
            }

            if (message.includes("forbidden") || message.includes("403")) {
                return new QueryExecutionError(
                    "Insufficient privileges to execute query",
                    QueryErrorCode.AuthorizationError,
                    error
                );
            }

            if (message.includes("rate limit") || message.includes("429")) {
                return new QueryExecutionError(
                    "Rate limit exceeded",
                    QueryErrorCode.RateLimitError,
                    error
                );
            }

            return new QueryExecutionError(
                error.message,
                QueryErrorCode.DataverseError,
                error
            );
        }

        return new QueryExecutionError(
            "An unknown error occurred during query execution",
            QueryErrorCode.UnknownError,
            error
        );
    }

    private hashQuery(query: IQueryDefinition): string {
        // Simple hash based on query structure
        const str = JSON.stringify({
            entity: query.entityName,
            columns: query.columns.sort(),
            filter: query.filter,
            orderBy: query.orderBy,
            top: query.top,
            distinct: query.distinct
        });

        return this.simpleHash(str);
    }

    private simpleHash(str: string): string {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return hash.toString(36);
    }

    private getCachedResult(queryHash: string): IQueryExecutionResult | null {
        const cached = this.resultCache.get(queryHash);

        if (!cached) {
            return null;
        }

        const now = Date.now();
        if (now - cached.timestamp > cached.ttl) {
            this.resultCache.delete(queryHash);
            return null;
        }

        return cached.result;
    }

    private cacheResult(queryHash: string, result: IQueryExecutionResult): void {
        this.resultCache.set(queryHash, {
            result,
            timestamp: Date.now(),
            ttl: this.defaultCacheTtl
        });

        // Limit cache size
        if (this.resultCache.size > 50) {
            const oldestKey = this.resultCache.keys().next().value;
            if (oldestKey) {
                this.resultCache.delete(oldestKey);
            }
        }
    }

    private cancelRequest(queryHash: string): void {
        const controller = this.activeRequests.get(queryHash);
        if (controller) {
            controller.abort();
            this.activeRequests.delete(queryHash);
        }
    }
}

// Singleton instance
export const queryExecutor = new QueryExecutor();

// Made with Bob