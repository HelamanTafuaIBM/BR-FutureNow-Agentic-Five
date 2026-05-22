import {
    downloadTextFile,
    downloadFetchXml,
    downloadJson,
    generateFetchXmlFilename,
    isDownloadSupported,
    estimateFileSize,
    formatFileSize
} from "./fileDownload";

// Mock DOM APIs
const mockClick = jest.fn();
const mockSetAttribute = jest.fn();
const mockCreateElement = jest.fn(() => ({
    setAttribute: mockSetAttribute,
    click: mockClick,
    style: {},
    href: "",
    download: ""
}));
const mockAppendChild = jest.fn();
const mockRemoveChild = jest.fn();
const mockCreateObjectURL = jest.fn(() => "blob:mock-url");
const mockRevokeObjectURL = jest.fn();

beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();

    // Setup global mocks
    Object.defineProperty(global, "document", {
        value: {
            createElement: mockCreateElement,
            body: {
                appendChild: mockAppendChild,
                removeChild: mockRemoveChild
            }
        },
        writable: true,
        configurable: true
    });

    Object.defineProperty(global, "URL", {
        value: {
            createObjectURL: mockCreateObjectURL,
            revokeObjectURL: mockRevokeObjectURL
        },
        writable: true,
        configurable: true
    });

    Object.defineProperty(global, "Blob", {
        value: jest.fn((content: any[], options: any) => ({
            content,
            options,
            size: content[0]?.length || 0
        })),
        writable: true,
        configurable: true
    });
});

afterEach(() => {
    jest.useRealTimers();
});

describe("fileDownload", () => {
    describe("downloadTextFile", () => {
        it("downloads text file with correct parameters", () => {
            downloadTextFile("test content", {
                filename: "test",
                extension: "txt",
                mimeType: "text/plain"
            });

            expect(mockCreateElement).toHaveBeenCalledWith("a");
            expect(mockAppendChild).toHaveBeenCalled();
            expect(mockClick).toHaveBeenCalled();

            // Fast-forward timers to trigger cleanup
            jest.advanceTimersByTime(100);

            expect(mockRemoveChild).toHaveBeenCalled();
            expect(mockRevokeObjectURL).toHaveBeenCalled();
        });

        it("uses default encoding when not specified", () => {
            downloadTextFile("test", {
                filename: "test",
                extension: "txt",
                mimeType: "text/plain"
            });

            expect(global.Blob).toHaveBeenCalledWith(
                ["test"],
                expect.objectContaining({
                    type: "text/plain;charset=utf-8"
                })
            );
        });

        it("uses custom encoding when specified", () => {
            downloadTextFile("test", {
                filename: "test",
                extension: "txt",
                mimeType: "text/plain",
                encoding: "iso-8859-1"
            });

            expect(global.Blob).toHaveBeenCalledWith(
                ["test"],
                expect.objectContaining({
                    type: "text/plain;charset=iso-8859-1"
                })
            );
        });

        it("handles empty content", () => {
            downloadTextFile("", {
                filename: "empty",
                extension: "txt",
                mimeType: "text/plain"
            });

            expect(mockClick).toHaveBeenCalled();
        });

        it("handles multiline content", () => {
            const content = "line 1\nline 2\nline 3";
            downloadTextFile(content, {
                filename: "multiline",
                extension: "txt",
                mimeType: "text/plain"
            });

            expect(mockClick).toHaveBeenCalled();
        });
    });

    describe("downloadFetchXml", () => {
        it("downloads FetchXML with generated filename", () => {
            const fetchXml = '<fetch><entity name="account" /></fetch>';
            downloadFetchXml(fetchXml, "account");

            expect(mockClick).toHaveBeenCalled();
            expect(global.Blob).toHaveBeenCalledWith(
                [fetchXml],
                expect.objectContaining({
                    type: "application/xml;charset=utf-8"
                })
            );
        });

        it("generates filename with entity name", () => {
            const fetchXml = '<fetch><entity name="contact" /></fetch>';
            downloadFetchXml(fetchXml, "contact");

            expect(mockClick).toHaveBeenCalled();
        });
    });

    describe("downloadJson", () => {
        it("downloads JSON with correct MIME type", () => {
            const jsonContent = '{"key": "value"}';
            downloadJson(jsonContent, "data");

            expect(mockClick).toHaveBeenCalled();
            expect(global.Blob).toHaveBeenCalledWith(
                [jsonContent],
                expect.objectContaining({
                    type: "application/json;charset=utf-8"
                })
            );
        });
    });

    describe("generateFetchXmlFilename", () => {
        it("generates filename with entity name and timestamp", () => {
            const filename = generateFetchXmlFilename("brcicls_client");

            expect(filename).toContain("brcicls_client");
            expect(filename).toContain("query");
            expect(filename).toMatch(/\d{8}/); // Date YYYYMMDD
            expect(filename).toMatch(/\d{6}/); // Time HHMMSS
        });

        it("generates unique filenames for different times", () => {
            const filename1 = generateFetchXmlFilename("entity");

            // Advance time by 1 second
            jest.advanceTimersByTime(1000);

            const filename2 = generateFetchXmlFilename("entity");

            // Filenames should be different due to timestamp
            expect(filename1).not.toBe(filename2);
        });

        it("handles entity names with underscores", () => {
            const filename = generateFetchXmlFilename("brcicls_work_order");

            expect(filename).toContain("brcicls_work_order");
        });
    });

    describe("isDownloadSupported", () => {
        it("returns true when all APIs are available", () => {
            const result = isDownloadSupported();
            expect(result).toBe(true);
        });

        it("returns false when Blob is unavailable", () => {
            Object.defineProperty(global, "Blob", {
                value: undefined,
                writable: true,
                configurable: true
            });

            const result = isDownloadSupported();
            expect(result).toBe(false);
        });

        it("returns false when URL is unavailable", () => {
            Object.defineProperty(global, "URL", {
                value: undefined,
                writable: true,
                configurable: true
            });

            const result = isDownloadSupported();
            expect(result).toBe(false);
        });

        it("returns false when document.createElement is unavailable", () => {
            Object.defineProperty(global, "document", {
                value: {},
                writable: true,
                configurable: true
            });

            const result = isDownloadSupported();
            expect(result).toBe(false);
        });
    });

    describe("estimateFileSize", () => {
        it("estimates size for simple text", () => {
            const size = estimateFileSize("hello world");
            expect(size).toBeGreaterThan(0);
        });

        it("returns 0 for empty string", () => {
            const size = estimateFileSize("");
            expect(size).toBe(0);
        });

        it("estimates larger size for longer content", () => {
            const shortContent = "short";
            const longContent = "a".repeat(1000);

            const shortSize = estimateFileSize(shortContent);
            const longSize = estimateFileSize(longContent);

            expect(longSize).toBeGreaterThan(shortSize);
        });

        it("handles special characters", () => {
            const content = '<xml attr="value">content & more</xml>';
            const size = estimateFileSize(content);
            expect(size).toBeGreaterThan(0);
        });
    });

    describe("formatFileSize", () => {
        it("formats bytes", () => {
            expect(formatFileSize(0)).toBe("0 Bytes");
            expect(formatFileSize(100)).toBe("100 Bytes");
            expect(formatFileSize(1023)).toBe("1023 Bytes");
        });

        it("formats kilobytes", () => {
            expect(formatFileSize(1024)).toBe("1 KB");
            expect(formatFileSize(1536)).toBe("1.5 KB");
            expect(formatFileSize(10240)).toBe("10 KB");
        });

        it("formats megabytes", () => {
            expect(formatFileSize(1048576)).toBe("1 MB");
            expect(formatFileSize(1572864)).toBe("1.5 MB");
            expect(formatFileSize(10485760)).toBe("10 MB");
        });

        it("formats gigabytes", () => {
            expect(formatFileSize(1073741824)).toBe("1 GB");
            expect(formatFileSize(1610612736)).toBe("1.5 GB");
        });

        it("rounds to 2 decimal places", () => {
            expect(formatFileSize(1234)).toBe("1.21 KB");
            expect(formatFileSize(1234567)).toBe("1.18 MB");
        });
    });
});

// Made with Bob