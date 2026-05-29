/**
 * Export Services Tests
 * Comprehensive tests for all export functionality.
 */

import { AttributeType, IAttributeMetadata, RequirementLevel } from "../types";
import { ExportFormat } from "./unifiedExportService";
import { validateExport } from "./exportValidationService";
import { estimateExportTime, isLargeDataset } from "./largeDatasetExportService";
import { CSVDelimiter } from "./csvExportService";

describe("Export Services", () => {
    const mockColumns: IAttributeMetadata[] = [
        {
            logicalName: "name",
            displayName: "Name",
            attributeType: AttributeType.String,
            isValidForRead: true,
            isSecured: false,
            requiredLevel: RequirementLevel.None
        },
        {
            logicalName: "age",
            displayName: "Age",
            attributeType: AttributeType.Integer,
            isValidForRead: true,
            isSecured: false,
            requiredLevel: RequirementLevel.None
        },
        {
            logicalName: "email",
            displayName: "Email",
            attributeType: AttributeType.String,
            isValidForRead: true,
            isSecured: false,
            requiredLevel: RequirementLevel.None
        }
    ];

    const mockData = [
        { name: "John Doe", age: 30, email: "john@example.com" },
        { name: "Jane Smith", age: 25, email: "jane@example.com" },
        { name: "Bob Johnson", age: 35, email: "bob@example.com" }
    ];

    describe("Export Validation", () => {
        it("validates successful export", () => {
            const result = validateExport(mockData, mockColumns, {
                format: ExportFormat.CSV,
                filename: "test_export",
                entityName: "contact"
            });

            expect(result.valid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it("detects missing filename", () => {
            const result = validateExport(mockData, mockColumns, {
                format: ExportFormat.CSV,
                filename: "",
                entityName: "contact"
            });

            expect(result.valid).toBe(false);
            expect(result.errors).toContain("Filename is required");
        });

        it("detects missing FetchXML for FetchXML export", () => {
            const result = validateExport(mockData, mockColumns, {
                format: ExportFormat.FetchXML,
                filename: "test",
                entityName: "contact"
            });

            expect(result.valid).toBe(false);
            expect(result.errors.some(e => e.includes("FetchXML"))).toBe(true);
        });

        it("warns about empty data", () => {
            const result = validateExport([], mockColumns, {
                format: ExportFormat.CSV,
                filename: "test",
                entityName: "contact"
            });

            expect(result.warnings.some(w => w.includes("No data"))).toBe(true);
        });

        it("detects invalid filename characters", () => {
            const result = validateExport(mockData, mockColumns, {
                format: ExportFormat.CSV,
                filename: "test<>file",
                entityName: "contact"
            });

            expect(result.valid).toBe(false);
            expect(result.errors.some(e => e.includes("invalid characters"))).toBe(true);
        });

        it("provides informational messages", () => {
            const result = validateExport(mockData, mockColumns, {
                format: ExportFormat.Excel,
                filename: "test",
                entityName: "contact",
                includeHeaders: true
            });

            expect(result.info.length).toBeGreaterThan(0);
            expect(result.info.some(i => i.includes("record"))).toBe(true);
        });
    });

    describe("Large Dataset Detection", () => {
        it("identifies small datasets", () => {
            expect(isLargeDataset(100)).toBe(false);
            expect(isLargeDataset(1000)).toBe(false);
            expect(isLargeDataset(5000)).toBe(false);
        });

        it("identifies large datasets", () => {
            expect(isLargeDataset(5001)).toBe(true);
            expect(isLargeDataset(10000)).toBe(true);
            expect(isLargeDataset(100000)).toBe(true);
        });
    });

    describe("Export Time Estimation", () => {
        it("estimates time for small datasets", () => {
            const time = estimateExportTime(100, ExportFormat.CSV);
            expect(time).toBeGreaterThan(0);
            expect(time).toBeLessThan(1000); // Less than 1 second
        });

        it("estimates time for large datasets", () => {
            const time = estimateExportTime(10000, ExportFormat.Excel);
            expect(time).toBeGreaterThan(1000); // More than 1 second
        });

        it("estimates different times for different formats", () => {
            const csvTime = estimateExportTime(1000, ExportFormat.CSV);
            const excelTime = estimateExportTime(1000, ExportFormat.Excel);
            
            expect(csvTime).not.toBe(excelTime);
        });
    });

    describe("Format-Specific Validation", () => {
        it("validates Excel-specific options", () => {
            const result = validateExport(mockData, mockColumns, {
                format: ExportFormat.Excel,
                filename: "test",
                entityName: "contact",
                includeQueryDetails: true,
                autoSizeColumns: true
            });

            expect(result.valid).toBe(true);
        });

        it("validates CSV delimiter options", () => {
            const result = validateExport(mockData, mockColumns, {
                format: ExportFormat.CSV,
                filename: "test",
                entityName: "contact",
                csvDelimiter: CSVDelimiter.Semicolon
            });

            expect(result.valid).toBe(true);
        });

        it("validates JSON metadata options", () => {
            const result = validateExport(mockData, mockColumns, {
                format: ExportFormat.JSON,
                filename: "test",
                entityName: "contact",
                includeMetadata: true,
                prettyPrint: true
            });

            expect(result.valid).toBe(true);
        });

        it("validates XML options", () => {
            const result = validateExport(mockData, mockColumns, {
                format: ExportFormat.XML,
                filename: "test",
                entityName: "contact",
                prettyPrint: true
            });

            expect(result.valid).toBe(true);
        });
    });

    describe("Column Validation", () => {
        it("detects missing columns", () => {
            const result = validateExport(mockData, [], {
                format: ExportFormat.CSV,
                filename: "test",
                entityName: "contact"
            });

            expect(result.valid).toBe(false);
            expect(result.errors.some(e => e.includes("No columns"))).toBe(true);
        });

        it("validates column structure", () => {
            const validColumns: IAttributeMetadata[] = [
                {
                    logicalName: "test",
                    displayName: "Test",
                    attributeType: AttributeType.String,
                    isValidForRead: true,
                    isSecured: false,
                    requiredLevel: RequirementLevel.None
                }
            ];

            const result = validateExport(mockData, validColumns, {
                format: ExportFormat.CSV,
                filename: "test",
                entityName: "contact"
            });

            expect(result.valid).toBe(true);
        });
    });

    describe("Record Count Limits", () => {
        it("warns about approaching Excel row limit", () => {
            const largeData = Array(1000000).fill(mockData[0]);
            
            const result = validateExport(largeData, mockColumns, {
                format: ExportFormat.Excel,
                filename: "test",
                entityName: "contact"
            });

            expect(result.warnings.some(w => w.includes("approaching"))).toBe(true);
        });

        it("handles normal record counts", () => {
            const result = validateExport(mockData, mockColumns, {
                format: ExportFormat.CSV,
                filename: "test",
                entityName: "contact"
            });

            expect(result.valid).toBe(true);
        });
    });

    describe("Special Characters Handling", () => {
        const specialData = [
            { name: "Test, User", age: 30, email: "test@example.com" },
            { name: 'User "Quoted"', age: 25, email: "quoted@example.com" },
            { name: "User\nNewline", age: 35, email: "newline@example.com" }
        ];

        it("validates data with special characters", () => {
            const result = validateExport(specialData, mockColumns, {
                format: ExportFormat.CSV,
                filename: "test",
                entityName: "contact"
            });

            expect(result.valid).toBe(true);
        });
    });

    describe("Null Value Handling", () => {
        const dataWithNulls = [
            { name: "John", age: null, email: "john@example.com" },
            { name: null, age: 25, email: null },
            { name: "Bob", age: 35, email: "bob@example.com" }
        ];

        it("validates data with null values", () => {
            const result = validateExport(dataWithNulls, mockColumns, {
                format: ExportFormat.CSV,
                filename: "test",
                entityName: "contact"
            });

            expect(result.valid).toBe(true);
        });
    });

    describe("Multiple Format Support", () => {
        const formats = [
            ExportFormat.Excel,
            ExportFormat.CSV,
            ExportFormat.TSV,
            ExportFormat.JSON,
            ExportFormat.JSONL,
            ExportFormat.XML
        ];

        formats.forEach(format => {
            it(`validates ${format} format`, () => {
                const result = validateExport(mockData, mockColumns, {
                    format,
                    filename: "test",
                    entityName: "contact"
                });

                expect(result.valid).toBe(true);
            });
        });
    });
});

// Made with Bob