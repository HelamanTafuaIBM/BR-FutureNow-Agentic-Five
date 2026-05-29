/**
 * Wildcard handler for pattern matching in query conditions.
 * Supports * (any characters) and ? (single character) wildcards.
 */

/**
 * Escapes special regex characters in a string.
 */
function escapeRegexSpecialChars(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Converts a wildcard pattern to a FetchXML like operator pattern.
 * @param pattern - The wildcard pattern with * and ? characters
 * @returns The converted pattern for FetchXML like operator
 */
export function convertWildcardToLikePattern(pattern: string): string {
    if (!pattern) {
        return pattern;
    }

    // Escape special characters except * and ?
    let result = '';
    for (let i = 0; i < pattern.length; i++) {
        const char = pattern[i];
        if (char === '*') {
            result += '%';
        } else if (char === '?') {
            result += '_';
        } else if (char === '%' || char === '_') {
            // Escape FetchXML wildcards if they appear literally
            result += '\\' + char;
        } else {
            result += char;
        }
    }

    return result;
}

/**
 * Validates a wildcard pattern.
 * @param pattern - The pattern to validate
 * @returns Validation result with error message if invalid
 */
export function validateWildcardPattern(pattern: string): { isValid: boolean; error?: string } {
    if (!pattern) {
        return { isValid: false, error: 'Pattern cannot be empty' };
    }

    // Check for invalid escape sequences
    if (pattern.includes('\\') && !pattern.match(/\\[%_]/)) {
        return { isValid: false, error: 'Invalid escape sequence. Only \\% and \\_ are allowed.' };
    }

    return { isValid: true };
}

/**
 * Tests if a value matches a wildcard pattern.
 * Useful for client-side validation and preview.
 * @param value - The value to test
 * @param pattern - The wildcard pattern
 * @param caseSensitive - Whether the match should be case-sensitive
 * @returns True if the value matches the pattern
 */
export function testWildcardPattern(value: string, pattern: string, caseSensitive: boolean = false): boolean {
    if (!value || !pattern) {
        return false;
    }

    // Convert wildcard pattern to regex
    let regexPattern = escapeRegexSpecialChars(pattern);
    regexPattern = regexPattern.replace(/\\\*/g, '.*').replace(/\\\?/g, '.');
    regexPattern = `^${regexPattern}$`;

    const flags = caseSensitive ? '' : 'i';
    const regex = new RegExp(regexPattern, flags);

    return regex.test(value);
}

/**
 * Detects if a pattern contains wildcards.
 * @param pattern - The pattern to check
 * @returns True if the pattern contains * or ? wildcards
 */
export function hasWildcards(pattern: string): boolean {
    return pattern.includes('*') || pattern.includes('?');
}

/**
 * Gets example patterns for UI display.
 * @returns Array of example patterns with descriptions
 */
export function getWildcardExamples(): Array<{ pattern: string; description: string; example: string }> {
    return [
        {
            pattern: 'John*',
            description: 'Starts with "John"',
            example: 'Matches: John, Johnson, Johnny'
        },
        {
            pattern: '*son',
            description: 'Ends with "son"',
            example: 'Matches: Johnson, Anderson, Wilson'
        },
        {
            pattern: '*and*',
            description: 'Contains "and"',
            example: 'Matches: Anderson, Sandra, Branding'
        },
        {
            pattern: 'J?hn',
            description: 'Single character wildcard',
            example: 'Matches: John, Jahn (but not Johnson)'
        },
        {
            pattern: 'A*son',
            description: 'Starts with A, ends with son',
            example: 'Matches: Anderson, Addison, Alison'
        },
        {
            pattern: '???',
            description: 'Exactly 3 characters',
            example: 'Matches: Bob, Tom, Jim'
        }
    ];
}

/**
 * Suggests a wildcard pattern based on user input.
 * @param input - The user's input value
 * @param matchType - The type of match desired
 * @returns Suggested wildcard pattern
 */
export function suggestWildcardPattern(
    input: string,
    matchType: 'startsWith' | 'endsWith' | 'contains' | 'exact'
): string {
    if (!input) {
        return '';
    }

    switch (matchType) {
        case 'startsWith':
            return `${input}*`;
        case 'endsWith':
            return `*${input}`;
        case 'contains':
            return `*${input}*`;
        case 'exact':
        default:
            return input;
    }
}

/**
 * Counts the number of wildcards in a pattern.
 * @param pattern - The pattern to analyze
 * @returns Object with counts of each wildcard type
 */
export function countWildcards(pattern: string): { asterisks: number; questionMarks: number; total: number } {
    const asterisks = (pattern.match(/\*/g) || []).length;
    const questionMarks = (pattern.match(/\?/g) || []).length;

    return {
        asterisks,
        questionMarks,
        total: asterisks + questionMarks
    };
}

// Made with Bob