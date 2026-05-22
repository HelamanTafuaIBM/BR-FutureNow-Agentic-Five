import {
    copyToClipboard,
    isClipboardAvailable,
    readFromClipboard
} from "./clipboard";

// Mock navigator.clipboard
const mockWriteText = jest.fn();
const mockReadText = jest.fn();

// Mock document.execCommand
const mockExecCommand = jest.fn();
const mockQueryCommandSupported = jest.fn();

beforeEach(() => {
    jest.clearAllMocks();

    // Reset navigator.clipboard
    Object.defineProperty(navigator, "clipboard", {
        value: {
            writeText: mockWriteText,
            readText: mockReadText
        },
        writable: true,
        configurable: true
    });

    // Reset window.isSecureContext
    Object.defineProperty(window, "isSecureContext", {
        value: true,
        writable: true,
        configurable: true
    });

    // Reset document.execCommand
    Object.defineProperty(document, "execCommand", {
        value: mockExecCommand,
        writable: true,
        configurable: true
    });

    // Reset document.queryCommandSupported
    Object.defineProperty(document, "queryCommandSupported", {
        value: mockQueryCommandSupported,
        writable: true,
        configurable: true
    });
});

describe("clipboard", () => {
    describe("copyToClipboard", () => {
        it("copies text using modern Clipboard API", async () => {
            mockWriteText.mockResolvedValue(undefined);

            const result = await copyToClipboard("test text");

            expect(result).toBe(true);
            expect(mockWriteText).toHaveBeenCalledWith("test text");
        });

        it("handles Clipboard API errors", async () => {
            mockWriteText.mockRejectedValue(new Error("Permission denied"));
            mockExecCommand.mockReturnValue(true);

            const result = await copyToClipboard("test text");

            // Should fall back to legacy method
            expect(result).toBe(true);
            expect(mockExecCommand).toHaveBeenCalledWith("copy");
        });

        it("uses legacy method when Clipboard API unavailable", async () => {
            // Remove Clipboard API
            Object.defineProperty(navigator, "clipboard", {
                value: undefined,
                writable: true,
                configurable: true
            });

            mockExecCommand.mockReturnValue(true);

            const result = await copyToClipboard("test text");

            expect(result).toBe(true);
            expect(mockExecCommand).toHaveBeenCalledWith("copy");
        });

        it("uses legacy method in non-secure context", async () => {
            Object.defineProperty(window, "isSecureContext", {
                value: false,
                writable: true,
                configurable: true
            });

            mockExecCommand.mockReturnValue(true);

            const result = await copyToClipboard("test text");

            expect(result).toBe(true);
            expect(mockExecCommand).toHaveBeenCalledWith("copy");
        });

        it("returns false when all methods fail", async () => {
            mockWriteText.mockRejectedValue(new Error("Failed"));
            mockExecCommand.mockReturnValue(false);

            const result = await copyToClipboard("test text");

            expect(result).toBe(false);
        });

        it("handles empty string", async () => {
            mockWriteText.mockResolvedValue(undefined);

            const result = await copyToClipboard("");

            expect(result).toBe(true);
            expect(mockWriteText).toHaveBeenCalledWith("");
        });

        it("handles multiline text", async () => {
            mockWriteText.mockResolvedValue(undefined);

            const multilineText = "line 1\nline 2\nline 3";
            const result = await copyToClipboard(multilineText);

            expect(result).toBe(true);
            expect(mockWriteText).toHaveBeenCalledWith(multilineText);
        });

        it("handles special characters", async () => {
            mockWriteText.mockResolvedValue(undefined);

            const specialText = '<xml attr="value">content & more</xml>';
            const result = await copyToClipboard(specialText);

            expect(result).toBe(true);
            expect(mockWriteText).toHaveBeenCalledWith(specialText);
        });
    });

    describe("isClipboardAvailable", () => {
        it("returns true when Clipboard API is available", () => {
            const result = isClipboardAvailable();
            expect(result).toBe(true);
        });

        it("returns true when execCommand is supported", () => {
            Object.defineProperty(navigator, "clipboard", {
                value: undefined,
                writable: true,
                configurable: true
            });

            mockQueryCommandSupported.mockReturnValue(true);

            const result = isClipboardAvailable();
            expect(result).toBe(true);
        });

        it("returns false when no clipboard method available", () => {
            Object.defineProperty(navigator, "clipboard", {
                value: undefined,
                writable: true,
                configurable: true
            });

            Object.defineProperty(window, "isSecureContext", {
                value: false,
                writable: true,
                configurable: true
            });

            mockQueryCommandSupported.mockReturnValue(false);

            const result = isClipboardAvailable();
            expect(result).toBe(false);
        });
    });

    describe("readFromClipboard", () => {
        it("reads text from clipboard", async () => {
            mockReadText.mockResolvedValue("clipboard content");

            const result = await readFromClipboard();

            expect(result).toBe("clipboard content");
            expect(mockReadText).toHaveBeenCalled();
        });

        it("returns null when Clipboard API unavailable", async () => {
            Object.defineProperty(navigator, "clipboard", {
                value: undefined,
                writable: true,
                configurable: true
            });

            const result = await readFromClipboard();

            expect(result).toBeNull();
        });

        it("returns null on permission error", async () => {
            mockReadText.mockRejectedValue(new Error("Permission denied"));

            const result = await readFromClipboard();

            expect(result).toBeNull();
        });

        it("returns null in non-secure context", async () => {
            Object.defineProperty(window, "isSecureContext", {
                value: false,
                writable: true,
                configurable: true
            });

            const result = await readFromClipboard();

            expect(result).toBeNull();
        });
    });
});

// Made with Bob