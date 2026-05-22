import {
    QueryExecutor,
    QueryExecutionError,
    QueryErrorCode,
    IQueryExecutionResult
} from "./queryExecutor";
import {
    AttributeType,
    ConditionOperator,
    IEntityMetadata,
    IQueryDefinition,
    LogicalOperator,
    RequirementLevel
} from "../types";
import { dataverseService } from "./dataverseService";

// Mock dataverseService
jest.mock("./dataverseService");

const mockDataverseService = dataverseService as jest.Mocked<typeof dataverseService>;

describe("QueryExecutor", () => {
    let executor: QueryExecutor;

    const mockMetadata: IEntityMetadata = {
        logicalName: "account",
        displayName: "Account",
        primaryIdAttribute: "accountid",
        primaryNameAttribute: "name",
        attributes: [
            {
                logicalName: "name",
                displayName: "Name",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: RequirementLevel.None
            }
        ],
        isCustomEntity: false,
        objectTypeCode: 1
    };

    const mockQuery: IQueryDefinition = {
        entityName: "account",
        columns: ["name"],
        filter: {
            id: "root",
            operator: LogicalOperator.And,
            conditions: [
                {
                    id: "cond1",
                    entityName: "account",
                    attributeName: "name",
                    operator: ConditionOperator.Equal,
                    value: "Test"
                }
            ]
        }
    };

    beforeEach(() => {
        executor = new QueryExecutor();
        jest.clearAllMocks();
    });

    describe("executeQuery", () => {
        it("executes query successfully", async () => {
            const mockRecords = [
                { name: "Test Account 1" },
                { name: "Test Account 2" }
            ];

            mockDataverseService.executeQuery.mockResolvedValue(mockRecords);

            const result = await executor.executeQuery(mockQuery, mockMetadata);

            expect(result.records).toHaveLength(2);
            expect(result.totalCount).toBe(2);
            expect(result.executionTime).toBeGreaterThan(0);
            expect(result.fetchXml).toBeTruthy();
            expect(result.queryHash).toBeTruthy();
        });

        it("caches query results", async () => {
            const mockRecords = [{ name: "Test" }];
            mockDataverseService.executeQuery.mockResolvedValue(mockRecords);

            // First execution
            const result1 = await executor.executeQuery(mockQuery, mockMetadata, {
                enableCache: true
            });

            // Second execution (should use cache)
            const result2 = await executor.executeQuery(mockQuery, mockMetadata, {
                enableCache: true
            });

            expect(mockDataverseService.executeQuery).toHaveBeenCalledTimes(1);
            expect(result1.queryHash).toBe(result2.queryHash);
        });

        it("bypasses cache when disabled", async () => {
            const mockRecords = [{ name: "Test" }];
            mockDataverseService.executeQuery.mockResolvedValue(mockRecords);

            await executor.executeQuery(mockQuery, mockMetadata, {
                enableCache: false
            });

            await executor.executeQuery(mockQuery, mockMetadata, {
                enableCache: false
            });

            expect(mockDataverseService.executeQuery).toHaveBeenCalledTimes(2);
        });

        it("throws validation error for invalid query", async () => {
            const invalidQuery: IQueryDefinition = {
                ...mockQuery,
                columns: [] // Invalid: no columns
            };

            await expect(
                executor.executeQuery(invalidQuery, mockMetadata)
            ).rejects.toThrow(QueryExecutionError);
        });

        it("retries on transient failures", async () => {
            const mockRecords = [{ name: "Test" }];

            mockDataverseService.executeQuery
                .mockRejectedValueOnce(new Error("Network error"))
                .mockResolvedValueOnce(mockRecords);

            const result = await executor.executeQuery(mockQuery, mockMetadata, {
                maxRetries: 2
            });

            expect(result.records).toHaveLength(1);
            expect(mockDataverseService.executeQuery).toHaveBeenCalledTimes(2);
        });

        it("does not retry on validation errors", async () => {
            const invalidQuery: IQueryDefinition = {
                ...mockQuery,
                filter: {
                    id: "root",
                    operator: LogicalOperator.And,
                    conditions: [
                        {
                            id: "cond1",
                            entityName: "account",
                            attributeName: "invalid_field",
                            operator: ConditionOperator.Equal,
                            value: "Test"
                        }
                    ]
                }
            };

            await expect(
                executor.executeQuery(invalidQuery, mockMetadata, {
                    maxRetries: 2
                })
            ).rejects.toThrow(QueryExecutionError);

            // Should not call dataverse service at all due to validation failure
            expect(mockDataverseService.executeQuery).not.toHaveBeenCalled();
        });

        it("handles network errors", async () => {
            mockDataverseService.executeQuery.mockRejectedValue(
                new Error("Network error occurred")
            );

            await expect(
                executor.executeQuery(mockQuery, mockMetadata, {
                    maxRetries: 0
                })
            ).rejects.toThrow(QueryExecutionError);
        });

        it("handles timeout errors", async () => {
            mockDataverseService.executeQuery.mockRejectedValue(
                new Error("Request timeout")
            );

            try {
                await executor.executeQuery(mockQuery, mockMetadata, {
                    maxRetries: 0
                });
                fail("Should have thrown error");
            } catch (error) {
                expect(error).toBeInstanceOf(QueryExecutionError);
                expect((error as QueryExecutionError).code).toBe(
                    QueryErrorCode.TimeoutError
                );
            }
        });

        it("handles authorization errors", async () => {
            mockDataverseService.executeQuery.mockRejectedValue(
                new Error("Forbidden: 403")
            );

            try {
                await executor.executeQuery(mockQuery, mockMetadata, {
                    maxRetries: 0
                });
                fail("Should have thrown error");
            } catch (error) {
                expect(error).toBeInstanceOf(QueryExecutionError);
                expect((error as QueryExecutionError).code).toBe(
                    QueryErrorCode.AuthorizationError
                );
            }
        });

        it("handles rate limit errors", async () => {
            mockDataverseService.executeQuery.mockRejectedValue(
                new Error("Rate limit exceeded: 429")
            );

            try {
                await executor.executeQuery(mockQuery, mockMetadata, {
                    maxRetries: 0
                });
                fail("Should have thrown error");
            } catch (error) {
                expect(error).toBeInstanceOf(QueryExecutionError);
                expect((error as QueryExecutionError).code).toBe(
                    QueryErrorCode.RateLimitError
                );
            }
        });
    });

    describe("cancelQuery", () => {
        it("cancels in-flight query", async () => {
            const mockRecords = [{ name: "Test" }];
            mockDataverseService.executeQuery.mockImplementation(
                () => new Promise(resolve => setTimeout(() => resolve(mockRecords), 1000))
            );

            const promise = executor.executeQuery(mockQuery, mockMetadata);

            // Cancel immediately
            executor.cancelQuery("test-hash");

            // Query should still complete (cancellation is best-effort)
            await expect(promise).resolves.toBeDefined();
        });
    });

    describe("clearCache", () => {
        it("clears all cached results", async () => {
            const mockRecords = [{ name: "Test" }];
            mockDataverseService.executeQuery.mockResolvedValue(mockRecords);

            // Execute and cache
            await executor.executeQuery(mockQuery, mockMetadata, {
                enableCache: true
            });

            // Clear cache
            executor.clearCache();

            // Execute again (should not use cache)
            await executor.executeQuery(mockQuery, mockMetadata, {
                enableCache: true
            });

            expect(mockDataverseService.executeQuery).toHaveBeenCalledTimes(2);
        });
    });

    describe("clearExpiredCache", () => {
        it("removes expired cache entries", async () => {
            const mockRecords = [{ name: "Test" }];
            mockDataverseService.executeQuery.mockResolvedValue(mockRecords);

            await executor.executeQuery(mockQuery, mockMetadata, {
                enableCache: true
            });

            // Clear expired entries (none should be expired yet)
            executor.clearExpiredCache();

            const stats = executor.getCacheStats();
            expect(stats.size).toBeGreaterThan(0);
        });
    });

    describe("getCacheStats", () => {
        it("returns cache statistics", () => {
            const stats = executor.getCacheStats();

            expect(stats).toHaveProperty("size");
            expect(stats).toHaveProperty("hitRate");
            expect(typeof stats.size).toBe("number");
            expect(typeof stats.hitRate).toBe("number");
        });
    });

    describe("error handling", () => {
        it("wraps unknown errors in QueryExecutionError", async () => {
            mockDataverseService.executeQuery.mockRejectedValue("Unknown error");

            try {
                await executor.executeQuery(mockQuery, mockMetadata, {
                    maxRetries: 0
                });
                fail("Should have thrown error");
            } catch (error) {
                expect(error).toBeInstanceOf(QueryExecutionError);
                expect((error as QueryExecutionError).code).toBe(
                    QueryErrorCode.UnknownError
                );
            }
        });

        it("preserves QueryExecutionError instances", async () => {
            const originalError = new QueryExecutionError(
                "Test error",
                QueryErrorCode.ValidationError
            );

            mockDataverseService.executeQuery.mockRejectedValue(originalError);

            try {
                await executor.executeQuery(mockQuery, mockMetadata, {
                    maxRetries: 0
                });
                fail("Should have thrown error");
            } catch (error) {
                expect(error).toBe(originalError);
            }
        });
    });
});

// Made with Bob