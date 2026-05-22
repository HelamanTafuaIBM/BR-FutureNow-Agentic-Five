$content = @'
export function escapeXml(value: string): string {
    return value
        .replace(/&/g, "&")
        .replace(/</g, "<")
        .replace(/>/g, ">")
        .replace(/"/g, """)
        .replace(/'/g, "'");
}

export function minifyXml(xml: string): string {
    return xml
        .replace(/>\s+</g, "><")
        .replace(/\s{2,}/g, " ")
        .trim();
}

export function formatXml(xml: string): string {
    const normalized = xml.replace(/>\s*</g, ">\n<").trim();
    const lines = normalized.split("\n");
    let indentLevel = 0;

    return lines
        .map((rawLine) => {
            const line = rawLine.trim();

            if (line.startsWith("</")) {
                indentLevel = Math.max(indentLevel - 1, 0);
            }

            const formattedLine = `${"  ".repeat(indentLevel)}${line}`;

            if (!line.startsWith("</") && !line.endsWith("/>") && !line.includes("</")) {
                indentLevel += 1;
            }

            return formattedLine;
        })
        .join("\n");
}

export function validateXml(xml: string): boolean {
    const trimmed = xml.trim();

    if (!trimmed.startsWith("<") || !trimmed.endsWith(">")) {
        return false;
    }

    const tagPattern = /<\/?([a-zA-Z][\w-]*)(?:\s[^<>]*)?\/?>/g;
    const stack: string[] = [];
    let match: RegExpExecArray | null = null;

    while ((match = tagPattern.exec(trimmed)) !== null) {
        const [fullMatch, tagName] = match;
        const isClosing = fullMatch.startsWith("</");
        const isSelfClosing = fullMatch.endsWith("/>");

        if (isClosing) {
            const lastTag = stack.pop();
            if (lastTag !== tagName) {
                return false;
            }
            continue;
        }

        if (!isSelfClosing) {
            stack.push(tagName);
        }
    }

    return stack.length === 0;
}

// Made with Bob
'@

Set-Content -Path "src/utils/xmlFormatter.ts" -Value $content -Encoding UTF8
Write-Host "File fixed successfully"

# Made with Bob
