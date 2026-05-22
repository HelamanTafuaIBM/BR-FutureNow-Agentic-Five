import {
    transformResults,
    transformRecord,
    formatAttributeValue,
    formatStringValue,
    formatIntegerValue,
    formatDecimalValue,
    formatMoneyValue,
    formatDateValue,
    formatBooleanValue,
    formatLookupValue,
    formatPicklistValue,
    formatMultiSelectPicklistValue,
    formatGuidValue
} from "./resultTransformer";
import {
    AttributeType,
    IAttributeMetadata,
    IEntityMetadata,
    IOptionSetValue,
    RequirementLevel
} from "../types";

describe("resultTransformer", () => {
    const mockAttribute: IAttributeMetadata = {
        logicalName: "name",
        displayName: "Name",
        attributeType: AttributeType.String,
        isValidForRead: true,
        isSecured: false,
        requiredLevel: RequirementLevel.None
    };

    const mockMetadata: IEntityMetadata = {
        logicalName: "account",
        displayName: "Account",
        primaryIdAttribute: "accountid",
        primaryNameAttribute: "name",
        attributes: [mockAttribute],
        isCustomEntity: false,
        objectTypeCode: 1
    };

    describe("formatStringValue", () => {
        it("formats short strings as-is", () => {
            expect(formatStringValue("Hello")).toBe("Hello");
        });

        it("truncates long strings", () => {
            const longString = "a".repeat(150);
            const result = formatStringValue(longString);
            expect(result).toHaveLength(103); // 100 + "..."
            expect(result.endsWith("...")).toBe(true);
        });

        it("handles empty strings", () => {
            expect(formatStringValue("")).toBe("");
        });
    });

    describe("formatIntegerValue", () => {
        it("formats integers with thousand separators", () => {
            expect(formatIntegerValue(1000)).toBe("1,000");
            expect(formatIntegerValue(1000000)).toBe("1,000,000");
        });

        it("handles zero", () => {
            expect(formatIntegerValue(0)).toBe("0");
        });

        it("handles negative numbers", () => {
            expect(formatIntegerValue(-1000)).toBe("-1,000");
        });

        it("handles invalid numbers", () => {
            expect(formatIntegerValue("invalid")).toBe("invalid");
        });
    });

    describe("formatDecimalValue", () => {
        it("formats decimals with 2 decimal places", () => {
            expect(formatDecimalValue(123.456)).toBe("123.46");
            expect(formatDecimalValue(1000.1)).toBe("1,000.10");
        });

        it("handles integers", () => {
            expect(formatDecimalValue(100)).toBe("100.00");
        });

        it("handles invalid numbers", () => {
            expect(formatDecimalValue("invalid")).toBe("invalid");
        });
    });

    describe("formatMoneyValue", () => {
        it("formats money with currency symbol", () => {
            expect(formatMoneyValue(1234.56)).toBe("$1,234.56");
            expect(formatMoneyValue(1000000)).toBe("$1,000,000.00");
        });

        it("handles zero", () => {
            expect(formatMoneyValue(0)).toBe("$0.00");
        });

        it("handles negative amounts", () => {
            expect(formatMoneyValue(-100.50)).toBe("-$100.50");
        });
    });

    describe("formatDateValue", () => {
        it("formats Date objects", () => {
            const date = new Date("2024-01-15T10:30:00Z");
            const result = formatDateValue(date);
            expect(result).toContain("2024");
            expect(result).toContain("01");
            expect(result).toContain("15");
        });

        it("formats ISO date strings", () => {
            const result = formatDateValue("2024-01-15T10:30:00Z");
            expect(result).toContain("2024");
        });

        it("handles invalid dates", () => {
            expect(formatDateValue("invalid")).toBe("invalid");
        });

        it("handles null/undefined", () => {
            expect(formatDateValue(null)).toBe("");
            expect(formatDateValue(undefined)).toBe("");
        });
    });

    describe("formatBooleanValue", () => {
        it("formats boolean true as Yes", () => {
            expect(formatBooleanValue(true)).toBe("Yes");
        });

        it("formats boolean false as No", () => {
            expect(formatBooleanValue(false)).toBe("No");
        });

        it("formats number 1 as Yes", () => {
            expect(formatBooleanValue(1)).toBe("Yes");
        });

        it("formats number 0 as No", () => {
            expect(formatBooleanValue(0)).toBe("No");
        });

        it("formats string 'true' as Yes", () => {
            expect(formatBooleanValue("true")).toBe("Yes");
            expect(formatBooleanValue("TRUE")).toBe("Yes");
        });

        it("formats string 'false' as No", () => {
            expect(formatBooleanValue("false")).toBe("No");
            expect(formatBooleanValue("FALSE")).toBe("No");
        });
    });

    describe("formatLookupValue", () => {
        it("formats GUID strings", () => {
            const guid = "12345678-1234-1234-1234-123456789012";
            expect(formatLookupValue(guid)).toBe("12345678-1234-1234-1234-123456789012");
        });

        it("extracts name from object", () => {
            const lookup = { name: "John Doe", id: "123" };
            expect(formatLookupValue(lookup)).toBe("John Doe");
        });

        it("extracts id from object without name", () => {
            const lookup = { id: "12345678-1234-1234-1234-123456789012" };
            expect(formatLookupValue(lookup)).toBe("12345678-1234-1234-1234-123456789012");
        });

        it("handles null/undefined", () => {
            expect(formatLookupValue(null)).toBe("");
            expect(formatLookupValue(undefined)).toBe("");
        });
    });

    describe("formatPicklistValue", () => {
        const options: IOptionSetValue[] = [
            { value: 1, label: "Active" },
            { value: 2, label: "Inactive" }
        ];

        it("formats picklist value with options", () => {
            expect(formatPicklistValue(1, options)).toBe("Active");
            expect(formatPicklistValue(2, options)).toBe("Inactive");
        });

        it("returns numeric value when option not found", () => {
            expect(formatPicklistValue(99, options)).toBe("99");
        });

        it("returns numeric value when no options provided", () => {
            expect(formatPicklistValue(1)).toBe("1");
        });

        it("handles null/undefined", () => {
            expect(formatPicklistValue(null, options)).toBe("");
            expect(formatPicklistValue(undefined, options)).toBe("");
        });
    });

    describe("formatMultiSelectPicklistValue", () => {
        const options: IOptionSetValue[] = [
            { value: 1, label: "Option 1" },
            { value: 2, label: "Option 2" },
            { value: 3, label: "Option 3" }
        ];

        it("formats comma-separated string values", () => {
            expect(formatMultiSelectPicklistValue("1,2", options)).toBe("Option 1, Option 2");
        });

        it("formats array values", () => {
            expect(formatMultiSelectPicklistValue([1, 3], options)).toBe("Option 1, Option 3");
        });

        it("handles values without options", () => {
            expect(formatMultiSelectPicklistValue("1,2")).toBe("1, 2");
        });

        it("handles empty values", () => {
            expect(formatMultiSelectPicklistValue("", options)).toBe("");
            expect(formatMultiSelectPicklistValue(null, options)).toBe("");
        });
    });

    describe("formatGuidValue", () => {
        it("removes braces from GUID", () => {
            expect(formatGuidValue("{12345678-1234-1234-1234-123456789012}")).toBe(
                "12345678-1234-1234-1234-123456789012"
            );
        });

        it("converts to lowercase", () => {
            expect(formatGuidValue("12345678-1234-1234-1234-123456789ABC")).toBe(
                "12345678-1234-1234-1234-123456789abc"
            );
        });

        it("handles null/undefined", () => {
            expect(formatGuidValue(null)).toBe("");
            expect(formatGuidValue(undefined)).toBe("");
        });
    });

    describe("formatAttributeValue", () => {
        it("formats string attributes", () => {
            const attr: IAttributeMetadata = {
                ...mockAttribute,
                attributeType: AttributeType.String
            };
            expect(formatAttributeValue("test", attr)).toBe("test");
        });

        it("formats integer attributes", () => {
            const attr: IAttributeMetadata = {
                ...mockAttribute,
                attributeType: AttributeType.Integer
            };
            expect(formatAttributeValue(1000, attr)).toBe("1,000");
        });

        it("formats money attributes", () => {
            const attr: IAttributeMetadata = {
                ...mockAttribute,
                attributeType: AttributeType.Money
            };
            expect(formatAttributeValue(100.50, attr)).toBe("$100.50");
        });

        it("handles null values", () => {
            expect(formatAttributeValue(null, mockAttribute)).toBe("");
        });
    });

    describe("transformRecord", () => {
        it("transforms record with attribute map", () => {
            const attributeMap = new Map([
                ["name", mockAttribute]
            ]);

            const record = { name: "Test Account" };
            const result = transformRecord(record, attributeMap);

            expect(result.name).toBe("Test Account");
        });

        it("keeps unknown attributes as-is", () => {
            const attributeMap = new Map([
                ["name", mockAttribute]
            ]);

            const record = { name: "Test", unknown: "value" };
            const result = transformRecord(record, attributeMap);

            expect(result.name).toBe("Test");
            expect(result.unknown).toBe("value");
        });
    });

    describe("transformResults", () => {
        it("transforms array of records", () => {
            const records = [
                { name: "Account 1" },
                { name: "Account 2" }
            ];

            const result = transformResults(records, mockMetadata);

            expect(result).toHaveLength(2);
            expect(result[0].name).toBe("Account 1");
            expect(result[1].name).toBe("Account 2");
        });

        it("handles empty array", () => {
            const result = transformResults([], mockMetadata);
            expect(result).toEqual([]);
        });
    });
});

// Made with Bob