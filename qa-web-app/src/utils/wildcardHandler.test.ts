import {
    convertWildcardToLikePattern,
    validateWildcardPattern,
    testWildcardPattern,
    hasWildcards,
    suggestWildcardPattern,
    countWildcards
} from "./wildcardHandler";

describe("wildcardHandler", () => {
    describe("convertWildcardToLikePattern", () => {
        it("should convert * to %", () => {
            expect(convertWildcardToLikePattern("test*")).toBe("test%");
            expect(convertWildcardToLikePattern("*test")).toBe("%test");
            expect(convertWildcardToLikePattern("*test*")).toBe("%test%");
        });

        it("should convert ? to _", () => {
            expect(convertWildcardToLikePattern("test?")).toBe("test_");
            expect(convertWildcardToLikePattern("?test")).toBe("_test");
            expect(convertWildcardToLikePattern("te?st")).toBe("te_st");
        });

        it("should handle mixed wildcards", () => {
            expect(convertWildcardToLikePattern("t*st?")).toBe("t%st_");
            expect(convertWildcardToLikePattern("?*test*?")).toBe("_%test%_");
        });

        it("should escape literal % and _", () => {
            expect(convertWildcardToLikePattern("test%")).toBe("test\\%");
            expect(convertWildcardToLikePattern("test_value")).toBe("test\\_value");
        });

        it("should handle empty string", () => {
            expect(convertWildcardToLikePattern("")).toBe("");
        });
    });

    describe("validateWildcardPattern", () => {
        it("should validate valid patterns", () => {
            expect(validateWildcardPattern("test*").isValid).toBe(true);
            expect(validateWildcardPattern("*test?").isValid).toBe(true);
            expect(validateWildcardPattern("simple").isValid).toBe(true);
        });

        it("should reject empty patterns", () => {
            const result = validateWildcardPattern("");
            expect(result.isValid).toBe(false);
            expect(result.error).toBe("Pattern cannot be empty");
        });

        it("should validate escaped sequences", () => {
            expect(validateWildcardPattern("test\\%").isValid).toBe(true);
            expect(validateWildcardPattern("test\\_value").isValid).toBe(true);
        });
    });

    describe("testWildcardPattern", () => {
        it("should match * wildcard", () => {
            expect(testWildcardPattern("Johnson", "John*")).toBe(true);
            expect(testWildcardPattern("John", "John*")).toBe(true);
            expect(testWildcardPattern("Johnny", "John*")).toBe(true);
            expect(testWildcardPattern("Jon", "John*")).toBe(false);
        });

        it("should match ? wildcard", () => {
            expect(testWildcardPattern("John", "J?hn")).toBe(true);
            expect(testWildcardPattern("Jahn", "J?hn")).toBe(true);
            expect(testWildcardPattern("Johnson", "J?hn")).toBe(false);
        });

        it("should handle case sensitivity", () => {
            expect(testWildcardPattern("JOHN", "john*", false)).toBe(true);
            expect(testWildcardPattern("JOHN", "john*", true)).toBe(false);
            expect(testWildcardPattern("john", "john*", true)).toBe(true);
        });

        it("should match complex patterns", () => {
            expect(testWildcardPattern("Anderson", "A*son")).toBe(true);
            expect(testWildcardPattern("Addison", "A*son")).toBe(true);
            expect(testWildcardPattern("Bob", "???")).toBe(true);
            expect(testWildcardPattern("Bobby", "???")).toBe(false);
        });
    });

    describe("hasWildcards", () => {
        it("should detect wildcards", () => {
            expect(hasWildcards("test*")).toBe(true);
            expect(hasWildcards("te?st")).toBe(true);
            expect(hasWildcards("*test?")).toBe(true);
        });

        it("should return false for no wildcards", () => {
            expect(hasWildcards("test")).toBe(false);
            expect(hasWildcards("simple string")).toBe(false);
        });
    });

    describe("suggestWildcardPattern", () => {
        it("should suggest startsWith pattern", () => {
            expect(suggestWildcardPattern("John", "startsWith")).toBe("John*");
        });

        it("should suggest endsWith pattern", () => {
            expect(suggestWildcardPattern("son", "endsWith")).toBe("*son");
        });

        it("should suggest contains pattern", () => {
            expect(suggestWildcardPattern("and", "contains")).toBe("*and*");
        });

        it("should suggest exact pattern", () => {
            expect(suggestWildcardPattern("John", "exact")).toBe("John");
        });
    });

    describe("countWildcards", () => {
        it("should count asterisks", () => {
            const result = countWildcards("test*value*");
            expect(result.asterisks).toBe(2);
            expect(result.questionMarks).toBe(0);
            expect(result.total).toBe(2);
        });

        it("should count question marks", () => {
            const result = countWildcards("te?t?");
            expect(result.asterisks).toBe(0);
            expect(result.questionMarks).toBe(2);
            expect(result.total).toBe(2);
        });

        it("should count mixed wildcards", () => {
            const result = countWildcards("*te?t*?");
            expect(result.asterisks).toBe(2);
            expect(result.questionMarks).toBe(2);
            expect(result.total).toBe(4);
        });
    });
});

// Made with Bob