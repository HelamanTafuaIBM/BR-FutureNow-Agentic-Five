/**
 * Lightweight XML syntax highlighter for FetchXML display.
 * Provides syntax highlighting without external dependencies.
 */

/**
 * Syntax highlighting theme colors.
 */
export interface ISyntaxTheme {
    tag: string;
    attribute: string;
    value: string;
    text: string;
    comment: string;
}

/**
 * Default light theme colors.
 */
export const lightTheme: ISyntaxTheme = {
    tag: "#0000ff",        // Blue for tags
    attribute: "#ff0000",  // Red for attributes
    value: "#a31515",      // Dark red for values
    text: "#000000",       // Black for text
    comment: "#008000"     // Green for comments
};

/**
 * Dark theme colors.
 */
export const darkTheme: ISyntaxTheme = {
    tag: "#569cd6",        // Light blue for tags
    attribute: "#9cdcfe",  // Cyan for attributes
    value: "#ce9178",      // Orange for values
    text: "#d4d4d4",       // Light gray for text
    comment: "#6a9955"     // Green for comments
};

/**
 * Highlight XML syntax with HTML spans.
 */
export function highlightXml(xml: string, theme: ISyntaxTheme = lightTheme): string {
    if (!xml) return "";

    let result = xml;

    // Escape HTML entities first
    result = escapeHtml(result);

    // Highlight XML comments
    result = result.replace(
        /(<!--.*?-->)/g,
        `<span style="color: ${theme.comment}">$1</span>`
    );

    // Highlight tags with attributes
    result = result.replace(
        /(<\/?)([\w-]+)((?:\s+[\w-]+(?:=(?:"[^"]*"|'[^']*'))?)*\s*)(\/?>)/g,
        (match, openBracket, tagName, attributes, closeBracket) => {
            // Highlight tag name
            const highlightedTag = `<span style="color: ${theme.tag}">${openBracket}${tagName}</span>`;

            // Highlight attributes
            const highlightedAttrs = attributes.replace(
                /([\w-]+)(=)("([^"]*)"|'([^']*)')/g,
                (_: string, attrName: string, equals: string, quotedValue: string) => {
                    return `<span style="color: ${theme.attribute}">${attrName}</span>${equals}<span style="color: ${theme.value}">${quotedValue}</span>`;
                }
            );

            // Highlight closing bracket
            const highlightedClose = `<span style="color: ${theme.tag}">${closeBracket}</span>`;

            return highlightedTag + highlightedAttrs + highlightedClose;
        }
    );

    return result;
}

/**
 * Escape HTML entities for safe display.
 */
function escapeHtml(text: string): string {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Generate highlighted XML with line numbers.
 */
export function highlightXmlWithLineNumbers(
    xml: string,
    theme: ISyntaxTheme = lightTheme
): string {
    const lines = xml.split("\n");
    const maxLineNumber = lines.length;
    const lineNumberWidth = String(maxLineNumber).length;

    const highlightedLines = lines.map((line, index) => {
        const lineNumber = (index + 1).toString().padStart(lineNumberWidth, " ");
        const highlightedLine = highlightXml(line, theme);

        return `<div style="display: flex;">
            <span style="color: #858585; user-select: none; padding-right: 1em; text-align: right; min-width: ${lineNumberWidth + 1}ch;">${lineNumber}</span>
            <span style="flex: 1;">${highlightedLine}</span>
        </div>`;
    });

    return highlightedLines.join("");
}

/**
 * Simple XML syntax highlighter for React components.
 * Returns an array of React-compatible elements.
 */
export interface IHighlightedToken {
    type: "tag" | "attribute" | "value" | "text" | "comment";
    content: string;
}

/**
 * Tokenize XML for React rendering.
 */
export function tokenizeXml(xml: string): IHighlightedToken[] {
    const tokens: IHighlightedToken[] = [];
    const regex = /(<\/?[\w-]+)|(\s+[\w-]+)|(=)|("([^"]*)"|'([^']*)')|(<!--.*?-->)|([^<>&]+)|(&[^;]+;)/g;

    let match: RegExpExecArray | null;

    while ((match = regex.exec(xml)) !== null) {
        const [fullMatch] = match;

        if (fullMatch.startsWith("<!--")) {
            tokens.push({ type: "comment", content: fullMatch });
        } else if (fullMatch.startsWith("<")) {
            tokens.push({ type: "tag", content: fullMatch });
        } else if (fullMatch.startsWith('"') || fullMatch.startsWith("'")) {
            tokens.push({ type: "value", content: fullMatch });
        } else if (fullMatch.match(/^\s+[\w-]+$/)) {
            tokens.push({ type: "attribute", content: fullMatch });
        } else {
            tokens.push({ type: "text", content: fullMatch });
        }
    }

    return tokens;
}

// Made with Bob