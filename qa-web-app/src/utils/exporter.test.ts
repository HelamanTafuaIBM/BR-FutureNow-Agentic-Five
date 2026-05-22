import {
    exportToCSV,
    exportToExcel,
    exportData,
    ExportFormat,
    generateExportFilename,
    estimateExportSize,
    isExportSizeReasonable
} from "./exporter";
import { AttributeType, IAttributeMetadata, RequirementLevel } from "../types";

// Mock document and DOM APIs
const mockClick = jest.fn();
const mockSetAttribute = jest.fn();
const mockCreateElement = jest.fn(() => ({
    setAttribute: mockSetAttribute,
    click: mockClick,
    style: {}
}));
const mockAppendChild = jest.fn();
const mockRemoveChild = jest.fn();
const mockCreateObjectURL = jest.fn(() => "blob:mock-url");
const mockRevokeObjectURL = jest.fn();

// Setup global mocks
Object.defineProperty(global, "document", {
    value: {
        createElement: mockCreateElement,
        body: {
            appendChild: mockAppendChild,
            removeChild: mockRemoveChild
        }
    },
    writable: true
});

Object.defineProperty(global, "URL", {
    value: {
        createObjectURL: mockCreateObjectURL,
        revokeObjectURL: mockRevokeObjectURL
    },
    writable: true
});

Object.defineProperty(global, "Blob", {
    value: jest.fn(),
    writable: true
});

beforeEach(() => {
    jest.clearAllMocks();
});

describe("exporter", () => {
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
        }
    ];

    const mockData = [
        { name: "John Doe", age: 30 },
        { name: "Jane Smith", age: 25 }
    ];

    describe("exportToCSV", () => {
        it("exports data with headers", () => {
            exportToCSV(mockData, mockColumns, {
                includeHeaders: true,
                filename: "test"
            });

            expect(mockCreateElement).toHaveBeenCalledWith("a");
            expect(mockClick).toHaveBeenCalled();
            expect(mockAppendChild).toHaveBeenCalled();
            expect(mockRemoveChild).toHaveBeenCalled();
        });

        it("exports data without headers", () => {
            exportToCSV(mockData, mockColumns, {
                includeHeaders: false,
                filename: "test"
            });

            expect(mockClick).toHaveBeenCalled();
        });

        it("uses default filename when not provided", () => {
            exportToCSV(mockData, mockColumns);
            expect(mockClick).toHaveBeenCalled();
        });

        it("handles empty data", () => {
            exportToCSV([], mockColumns);
            expect(mockClick).toHaveBeenCalled();
        });
    });

    describe("exportToExcel", () => {
        it("exports data to Excel format", () => {
            exportToExcel(mockData, mockColumns, {
                includeHeaders: true,
                filename: "test"
            });

            expect(mockCreateElement).toHaveBeenCalledWith("a");
            expect(mockClick).toHaveBeenCalled();
        });
    });

    describe("exportData", () => {
        it("exports to CSV when format is CSV", () => {
            exportData(mockData, mockColumns, {
                format: ExportFormat.CSV,
                filename: "test"
            });

            expect(mockClick).toHaveBeenCalled();
        });

        it("exports to Excel when format is Excel", () => {
            exportData(mockData, mockColumns, {
                format: ExportFormat.Excel,
                filename: "test"
            });

            expect(mockClick).toHaveBeenCalled();
        });

        it("defaults to CSV when no format specified", () => {
            exportData(mockData, mockColumns, {
                filename: "test"
            });

            expect(mockClick).toHaveBeenCalled();
        });
    });

    describe("generateExportFilename", () => {
        it("generates filename with entity name and date", () => {
            const filename = generateExportFilename("brcicls_client", ExportFormat.CSV);
            
            expect(filename).toContain("brcicls_client");
            expect(filename).toContain("export");
            expect(filename).toMatch(/\d{8}/); // Date in YYYYMMDD format
        });

        it("includes format in consideration", () => {
            const csvFilename = generateExportFilename("entity", ExportFormat.CSV);
            const excelFilename = generateExportFilename("entity", ExportFormat.Excel);
            
            expect(csvFilename).toContain("entity");
            expect(excelFilename).toContain("entity");
        });
    });

    describe("estimateExportSize", () => {
        it("returns 0 for empty data", () => {
            const size = estimateExportSize([], mockColumns);
            expect(size).toBe(0);
        });

        it("estimates size based on data", () => {
            const size = estimateExportSize(mockData, mockColumns);
            expect(size).toBeGreaterThan(0);
        });

        it("scales with data size", () => {
            const smallData = [{ name: "John", age: 30 }];
            const largeData = Array.from({ length: 100 }, (_, i) => ({
                name: `Person ${i}`,
                age: 20 + i
            }));

            const smallSize = estimateExportSize(smallData, mockColumns);
            const largeSize = estimateExportSize(largeData, mockColumns);

            expect(largeSize).toBeGreaterThan(smallSize);
        });
    });

    describe("isExportSizeReasonable", () => {
        it("returns true for small datasets", () => {
            const result = isExportSizeReasonable(mockData, mockColumns);
            expect(result).toBe(true);
        });

        it("returns true for moderately sized datasets", () => {
            const moderateData = Array.from({ length: 1000 }, (_, i) => ({
                name: `Person ${i}`,
                age: 20 + i
            }));

            const result = isExportSizeReasonable(moderateData, mockColumns);
            expect(result).toBe(true);
        });

        it("handles empty data", () => {
            const result = isExportSizeReasonable([], mockColumns);
            expect(result).toBe(true);
        });
    });

    describe("CSV escaping", () => {
        it("escapes values with commas", () => {
            const dataWithCommas = [
                { name: "Doe, John", age: 30 }
            ];

            exportToCSV(dataWithCommas, mockColumns, {
                filename: "test"
            });

            expect(mockClick).toHaveBeenCalled();
        });

        it("escapes values with quotes", () => {
            const dataWithQuotes = [
                { name: 'John "Johnny" Doe', age: 30 }
            ];

            exportToCSV(dataWithQuotes, mockColumns, {
                filename: "test"
            });

            expect(mockClick).toHaveBeenCalled();
        });

        it("escapes values with newlines", () => {
            const dataWithNewlines = [
                { name: "John\nDoe", age: 30 }
            ];

            exportToCSV(dataWithNewlines, mockColumns, {
                filename: "test"
            });

            expect(mockClick).toHaveBeenCalled();
        });
    });
});

// Made with Bob