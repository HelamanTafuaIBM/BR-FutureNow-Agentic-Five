import {
    formatValue,
    formatStringValue,
    formatIntegerValue,
    formatDecimalValue,
    formatMoneyValue,
    formatDateValue,
    formatBooleanValue,
    formatLookupValue,
    formatPicklistValue,
    formatMultiSelectPicklistValue,
    formatGuidValue,
    truncateText
} from "./dataFormatter";
import { AttributeType, IAttributeMetadata, RequirementLevel } from "../types";

describe("dataFormatter", () => {
    describe("formatStringValue", () => {
        it("returns string as-is when under max length", () => {
            expect(formatStringValue("Hello World")).toBe("Hello World");
        });

        it("truncates long strings", () => {
            const longString = "a".repeat(150);
            const result = formatStringValue(longString);
            expect(result).toHaveLength(103); // 100 chars + "..."
            expect(result.endsWith("...")).toBe(true);
        });
    });

    describe("formatIntegerValue", () => {
        it("formats integers with thousand separators", () => {
            expect(formatIntegerValue(1000)).toBe("1,000");
            expect(formatIntegerValue(1234567)).toBe("1,234,567");
        });

        it("handles negative numbers", () => {
            expect(formatIntegerValue(-1000)).toBe("-1,000");
        });

        it("handles zero", () => {
            expect(formatIntegerValue(0)).toBe("0");
        });
    });

    describe("formatDecimalValue", () => {
        it("formats decimals with 2 decimal places", () => {
            expect(formatDecimalValue(123.456)).toBe("123.46");
            expect(formatDecimalValue(1000.1)).toBe("1,000.10");
        });

        it("adds decimal places when needed", () => {
            expect(formatDecimalValue(100)).toBe("100.00");
        });
    });

    describe("formatMoneyValue", () => {
        it("formats money with currency symbol", () => {
            const result = formatMoneyValue(1234.56);
            expect(result).toContain("1,234.56");
            expect(result).toContain("$");
        });

        it("handles money object with currency", () => {
            const result = formatMoneyValue({ value: 1234.56, currency: "USD" });
            expect(result).toContain("1,234.56");
        });

        it("handles zero", () => {
            const result = formatMoneyValue(0);
            expect(result).toContain("0.00");
        });
    });

    describe("formatDateValue", () => {
        it("formats date strings", () => {
            const result = formatDateValue("2024-01-15T10:30:00Z");
            expect(result).toContain("Jan");
            expect(result).toContain("15");
            expect(result).toContain("2024");
        });

        it("formats Date objects", () => {
            const date = new Date("2024-01-15T10:30:00Z");
            const result = formatDateValue(date);
            expect(result).toContain("Jan");
            expect(result).toContain("15");
        });

        it("handles invalid dates", () => {
            const result = formatDateValue("invalid-date");
            expect(result).toBe("invalid-date");
        });
    });

    describe("formatBooleanValue", () => {
        it("formats true as Yes", () => {
            expect(formatBooleanValue(true)).toBe("Yes");
            expect(formatBooleanValue(1)).toBe("Yes");
        });

        it("formats false as No", () => {
            expect(formatBooleanValue(false)).toBe("No");
            expect(formatBooleanValue(0)).toBe("No");
        });
    });

    describe("formatLookupValue", () => {
        it("returns string values as-is", () => {
            expect(formatLookupValue("John Doe")).toBe("John Doe");
        });

        it("extracts name from lookup object", () => {
            const lookup = { id: "123", name: "John Doe", entityType: "contact" };
            expect(formatLookupValue(lookup)).toBe("John Doe");
        });

        it("falls back to id if name not present", () => {
            const lookup = { id: "123", entityType: "contact" };
            expect(formatLookupValue(lookup)).toBe("123");
        });

        it("handles Name property (capital N)", () => {
            const lookup = { id: "123", Name: "John Doe" };
            expect(formatLookupValue(lookup)).toBe("John Doe");
        });
    });

    describe("formatPicklistValue", () => {
        const options = [
            { value: 1, label: "Active" },
            { value: 2, label: "Inactive" },
            { value: 3, label: "Pending" }
        ];

        it("returns label for known value", () => {
            expect(formatPicklistValue(1, options)).toBe("Active");
            expect(formatPicklistValue(2, options)).toBe("Inactive");
        });

        it("returns value as string for unknown value", () => {
            expect(formatPicklistValue(99, options)).toBe("99");
        });

        it("returns value as string when no options provided", () => {
            expect(formatPicklistValue(1)).toBe("1");
        });
    });

    describe("formatMultiSelectPicklistValue", () => {
        const options = [
            { value: 1, label: "Red" },
            { value: 2, label: "Green" },
            { value: 3, label: "Blue" }
        ];

        it("formats array of values", () => {
            expect(formatMultiSelectPicklistValue([1, 2], options)).toBe("Red, Green");
        });

        it("formats single value", () => {
            expect(formatMultiSelectPicklistValue(1, options)).toBe("Red");
        });

        it("handles unknown values", () => {
            expect(formatMultiSelectPicklistValue([1, 99], options)).toBe("Red, 99");
        });

        it("handles no options", () => {
            expect(formatMultiSelectPicklistValue([1, 2])).toBe("1, 2");
        });
    });

    describe("formatGuidValue", () => {
        it("removes braces and converts to lowercase", () => {
            expect(formatGuidValue("{12345678-1234-1234-1234-123456789ABC}"))
                .toBe("12345678-1234-1234-1234-123456789abc");
        });

        it("handles guid without braces", () => {
            expect(formatGuidValue("12345678-1234-1234-1234-123456789ABC"))
                .toBe("12345678-1234-1234-1234-123456789abc");
        });
    });

    describe("formatValue", () => {
        it("formats string attributes", () => {
            const attr: IAttributeMetadata = {
                logicalName: "name",
                displayName: "Name",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: RequirementLevel.None
            };
            expect(formatValue("John Doe", attr)).toBe("John Doe");
        });

        it("formats integer attributes", () => {
            const attr: IAttributeMetadata = {
                logicalName: "count",
                displayName: "Count",
                attributeType: AttributeType.Integer,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: RequirementLevel.None
            };
            expect(formatValue(1000, attr)).toBe("1,000");
        });

        it("formats boolean attributes", () => {
            const attr: IAttributeMetadata = {
                logicalName: "isactive",
                displayName: "Is Active",
                attributeType: AttributeType.Boolean,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: RequirementLevel.None
            };
            expect(formatValue(true, attr)).toBe("Yes");
        });

        it("returns empty string for null values", () => {
            const attr: IAttributeMetadata = {
                logicalName: "name",
                displayName: "Name",
                attributeType: AttributeType.String,
                isValidForRead: true,
                isSecured: false,
                requiredLevel: RequirementLevel.None
            };
            expect(formatValue(null, attr)).toBe("");
            expect(formatValue(undefined, attr)).toBe("");
        });
    });

    describe("truncateText", () => {
        it("returns text as-is when under max length", () => {
            expect(truncateText("Hello", 10)).toBe("Hello");
        });

        it("truncates text when over max length", () => {
            expect(truncateText("Hello World", 5)).toBe("Hello...");
        });

        it("handles exact length", () => {
            expect(truncateText("Hello", 5)).toBe("Hello");
        });
    });
});

// Made with Bob