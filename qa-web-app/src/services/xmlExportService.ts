/**
 * XML Export Service
 * Provides XML export functionality with schema support.
 */

import { IAttributeMetadata, AttributeType } from "../types";
import { formatValue } from "../utils/dataFormatter";

/**
 * XML export options.
 */
export interface IXMLExportOptions {
    /**
     * Filename (without extension).
     */
    filename: string;
    /**
     * Pretty print (indented) XML.
     */
    prettyPrint?: boolean;
    /**
     * Indentation string (when pretty printing).
     */
    indent?: string;
    /**
     * Root element name.
     */
    rootElement?: string;
    /**
     * Record element name.
     */
    recordElement?: string;
    /**
     * Include XML declaration.
     */
    includeDeclaration?: boolean;
    /**
     * Include schema reference.
     */
    includeSchema?: boolean;
    /**
     * Use attributes instead of elements for simple values.
     */
    useAttributes?: boolean;
}

/**
 * Export data to XML format.
 */
export function exportToXML(
    data: any[],
    columns: IAttributeMetadata[],
    options: IXMLExportOptions
): void {
    const {
        filename,
        prettyPrint = true,
        indent = "  ",
        rootElement = "Records",
        recordElement = "Record",
        includeDeclaration = true,
        includeSchema = false,
        useAttributes = false
    } = options;

    let xml = "";

    // Add XML declaration
    if (includeDeclaration) {
        xml += '<?xml version="1.0" encoding="UTF-8"?>\n';
    }

    // Start root element
    xml += `<${rootElement}`;
    
    // Add schema reference if requested
    if (includeSchema) {
        xml += ' xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';
    }
    
    xml += ">\n";

    // Add records
    for (const item of data) {
        xml += generateRecordXML(
            item,
            columns,
            recordElement,
            useAttributes,
            prettyPrint ? indent : ""
        );
    }

    // Close root element
    xml += `</${rootElement}>`;

    // Trigger download
    downloadXML(xml, `${filename}.xml`);
}

/**
 * Generate XML for a single record.
 */
function generateRecordXML(
    record: any,
    columns: IAttributeMetadata[],
    recordElement: string,
    useAttributes: boolean,
    indent: string
): string {
    let xml = "";

    if (useAttributes) {
        // Use attributes for simple values
        xml += `${indent}<${recordElement}`;
        
        for (const col of columns) {
            const value = record[col.logicalName];
            const formatted = formatValue(value, col);
            const escaped = escapeXMLAttribute(formatted);
            xml += ` ${col.logicalName}="${escaped}"`;
        }
        
        xml += " />\n";
    } else {
        // Use child elements
        xml += `${indent}<${recordElement}>\n`;
        
        for (const col of columns) {
            const value = record[col.logicalName];
            const formatted = formatValue(value, col);
            const escaped = escapeXMLContent(formatted);
            xml += `${indent}  <${col.logicalName}>${escaped}</${col.logicalName}>\n`;
        }
        
        xml += `${indent}</${recordElement}>\n`;
    }

    return xml;
}

/**
 * Escape XML attribute value.
 */
function escapeXMLAttribute(value: string): string {
    if (value === null || value === undefined) {
        return "";
    }

    const str = String(value);
    return str
        .replace(/&/g, "&#38;")
        .replace(/</g, "&#60;")
        .replace(/>/g, "&#62;")
        .replace(/"/g, "&#34;")
        .replace(/'/g, "'");
}

/**
 * Escape XML content.
 */
function escapeXMLContent(value: string): string {
    if (value === null || value === undefined) {
        return "";
    }

    const str = String(value);
    return str
        .replace(/&/g, "&#38;")
        .replace(/</g, "&#60;")
        .replace(/>/g, "&#62;");
}

/**
 * Download XML file.
 */
function downloadXML(content: string, filename: string): void {
    const blob = new Blob([content], {
        type: "application/xml;charset=utf-8;"
    });

    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";

    document.body.appendChild(link);
    link.click();

    // Cleanup
    setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, 100);
}

/**
 * Export with XSD schema.
 */
export function exportWithXSD(
    data: any[],
    columns: IAttributeMetadata[],
    filename: string,
    entityName: string
): void {
    // Generate XSD schema
    const xsd = generateXSDSchema(columns, entityName);
    
    // Generate XML data
    const xml = generateXMLWithSchemaRef(data, columns, entityName, `${filename}.xsd`);

    // Download both files
    downloadXML(xsd, `${filename}.xsd`);
    
    setTimeout(() => {
        downloadXML(xml, `${filename}.xml`);
    }, 200);
}

/**
 * Generate XSD schema.
 */
function generateXSDSchema(
    columns: IAttributeMetadata[],
    entityName: string
): string {
    let xsd = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xsd += '<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">\n';
    xsd += `  <xs:element name="${entityName}Records">\n`;
    xsd += '    <xs:complexType>\n';
    xsd += '      <xs:sequence>\n';
    xsd += `        <xs:element name="${entityName}" maxOccurs="unbounded">\n`;
    xsd += '          <xs:complexType>\n';
    xsd += '            <xs:sequence>\n';

    for (const col of columns) {
        const xsdType = getXSDType(col.attributeType);
        xsd += `              <xs:element name="${col.logicalName}" type="xs:${xsdType}" />\n`;
    }

    xsd += '            </xs:sequence>\n';
    xsd += '          </xs:complexType>\n';
    xsd += '        </xs:element>\n';
    xsd += '      </xs:sequence>\n';
    xsd += '    </xs:complexType>\n';
    xsd += '  </xs:element>\n';
    xsd += '</xs:schema>';

    return xsd;
}

/**
 * Get XSD type from attribute type.
 */
function getXSDType(attributeType: AttributeType): string {
    switch (attributeType) {
        case AttributeType.Integer:
            return "integer";
        case AttributeType.Decimal:
        case AttributeType.Double:
        case AttributeType.Money:
            return "decimal";
        case AttributeType.Boolean:
            return "boolean";
        case AttributeType.DateTime:
            return "dateTime";
        default:
            return "string";
    }
}

/**
 * Generate XML with schema reference.
 */
function generateXMLWithSchemaRef(
    data: any[],
    columns: IAttributeMetadata[],
    entityName: string,
    schemaFile: string
): string {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += `<${entityName}Records`;
    xml += ' xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';
    xml += ` xsi:noNamespaceSchemaLocation="${schemaFile}">\n`;

    for (const item of data) {
        xml += generateRecordXML(item, columns, entityName, false, "  ");
    }

    xml += `</${entityName}Records>`;

    return xml;
}

/**
 * Estimate XML file size.
 */
export function estimateXMLSize(
    data: any[],
    columns: IAttributeMetadata[],
    options: Partial<IXMLExportOptions> = {}
): number {
    if (data.length === 0) {
        return 0;
    }

    const {
        rootElement = "Records",
        recordElement = "Record",
        useAttributes = false
    } = options;

    // Estimate based on structure
    let sampleSize = 0;

    // XML declaration
    sampleSize += 50;

    // Root element
    sampleSize += rootElement.length * 2 + 5;

    // Sample record
    const sampleRecord = data[0];
    let recordSize = recordElement.length * 2 + 5;

    for (const col of columns) {
        const value = sampleRecord[col.logicalName];
        const formatted = formatValue(value, col);
        
        if (useAttributes) {
            recordSize += col.logicalName.length + formatted.length + 4;
        } else {
            recordSize += col.logicalName.length * 2 + formatted.length + 5;
        }
    }

    sampleSize += recordSize * data.length;

    return sampleSize;
}

/**
 * Validate XML export options.
 */
export function validateXMLOptions(options: IXMLExportOptions): {
    valid: boolean;
    errors: string[];
} {
    const errors: string[] = [];

    if (!options.filename || options.filename.trim().length === 0) {
        errors.push("Filename is required");
    }

    if (options.rootElement && !isValidXMLName(options.rootElement)) {
        errors.push("Invalid root element name");
    }

    if (options.recordElement && !isValidXMLName(options.recordElement)) {
        errors.push("Invalid record element name");
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

/**
 * Check if string is a valid XML name.
 */
function isValidXMLName(name: string): boolean {
    // XML name must start with letter or underscore
    // and contain only letters, digits, hyphens, underscores, and periods
    const xmlNameRegex = /^[a-zA-Z_][\w.-]*$/;
    return xmlNameRegex.test(name);
}

// Made with Bob