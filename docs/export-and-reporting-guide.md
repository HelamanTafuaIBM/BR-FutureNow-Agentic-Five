# Export and Reporting Features Guide

This guide covers the comprehensive export and reporting capabilities implemented in the Advanced Find application.

## Overview

The application supports multiple export formats with professional formatting, large dataset handling, and extensive customization options.

## Supported Export Formats

### 1. Excel (XLSX)
- **Features:**
  - Professional formatting with bold headers and background colors
  - Auto-sized columns based on content
  - Frozen header row for easy scrolling
  - Auto-filter on header row
  - Optional query details sheet with metadata
  - Support for multiple sheets
  - Proper data type formatting (dates, numbers, currency)

- **Use Cases:**
  - Professional reports requiring formatting
  - Data analysis in Excel
  - Sharing with stakeholders who use Excel

- **Limitations:**
  - Maximum 1,048,576 rows (Excel limit)
  - File size limit: 100 MB

### 2. CSV (Comma-Separated Values)
- **Features:**
  - Configurable delimiter (comma, semicolon, tab, pipe)
  - UTF-8 encoding with BOM
  - Proper escaping of special characters
  - Quote handling for values with delimiters
  - Line break handling

- **Use Cases:**
  - Data import into other systems
  - Large datasets (supports millions of records)
  - Universal compatibility

- **Limitations:**
  - No formatting
  - File size limit: 200 MB

### 3. TSV (Tab-Separated Values)
- **Features:**
  - Tab delimiter for Excel compatibility
  - Same features as CSV
  - Better for data with commas

- **Use Cases:**
  - Excel import without comma conflicts
  - Data exchange with tab-delimited systems

### 4. JSON
- **Features:**
  - Pretty print option with indentation
  - Optional metadata (entity name, export date, record count)
  - Structured data format
  - Schema support

- **Use Cases:**
  - API integration
  - Web applications
  - Data processing with JavaScript/Python

- **Limitations:**
  - File size limit: 150 MB

### 5. JSON Lines (JSONL)
- **Features:**
  - One JSON object per line
  - Efficient for streaming
  - Easy to process line-by-line

- **Use Cases:**
  - Big data processing
  - Log file format
  - Streaming data pipelines

### 6. XML
- **Features:**
  - Pretty print with indentation
  - Optional XSD schema generation
  - Configurable element/attribute structure
  - Proper XML escaping

- **Use Cases:**
  - Legacy system integration
  - SOAP web services
  - Data exchange with XML-based systems

- **Limitations:**
  - File size limit: 100 MB

### 7. FetchXML
- **Features:**
  - Export the query definition itself
  - Can be imported back into the system
  - Useful for sharing queries

- **Use Cases:**
  - Query backup
  - Query sharing between users
  - Documentation

## Using the Export Features

### Basic Export

```typescript
import { exportData, ExportFormat } from './services/unifiedExportService';

// Export to Excel
exportData(data, columns, {
    format: ExportFormat.Excel,
    filename: 'my_export',
    entityName: 'contact',
    includeHeaders: true,
    autoSizeColumns: true
});
```

### Export with Options Dialog

```typescript
import { ExportOptionsDialog } from './components/Export/ExportOptionsDialog';

<ExportOptionsDialog
    isOpen={showDialog}
    data={queryResults}
    columns={selectedColumns}
    entityName="contact"
    fetchXml={currentFetchXml}
    onExport={(options) => {
        exportData(queryResults, selectedColumns, options);
    }}
    onDismiss={() => setShowDialog(false)}
/>
```

### Large Dataset Export

```typescript
import { exportLargeDataset } from './services/largeDatasetExportService';

// Export with progress tracking
await exportLargeDataset(data, columns, {
    format: ExportFormat.CSV,
    filename: 'large_export',
    chunkSize: 1000,
    onProgress: (progress) => {
        console.log(`${progress.percentage}% complete`);
        console.log(progress.status);
    }
});
```

### Export with Progress Dialog

```typescript
import { ExportProgressDialog } from './components/Export/ExportProgressDialog';

const [progress, setProgress] = useState({ current: 0, total: 0, percentage: 0, status: '' });

<ExportProgressDialog
    isOpen={isExporting}
    progress={progress.percentage}
    current={progress.current}
    total={progress.total}
    status={progress.status}
    canCancel={true}
    onCancel={() => cancelToken.cancelled = true}
/>
```

## Export Options

### Common Options

- **filename**: Base filename (extension added automatically)
- **format**: Export format (Excel, CSV, JSON, etc.)
- **includeHeaders**: Include column headers (CSV, Excel, TSV)
- **entityName**: Entity name for metadata

### Format-Specific Options

#### Excel Options
- **autoSizeColumns**: Auto-size columns based on content
- **includeQueryDetails**: Add query details sheet
- **freezeHeader**: Freeze header row
- **addFilters**: Add auto-filter to headers

#### CSV Options
- **csvDelimiter**: Delimiter character (comma, semicolon, tab, pipe)
- **includeBOM**: Include UTF-8 BOM
- **quoteAll**: Quote all values (not just those with special characters)

#### JSON/XML Options
- **prettyPrint**: Format with indentation
- **includeMetadata**: Include export metadata

## Data Transformation

### Automatic Transformations

The export system automatically transforms data for better readability:

- **Lookup values**: Converted to display names
- **Picklist values**: Converted to labels
- **Dates**: Formatted consistently
- **Numbers**: Formatted with locale
- **Booleans**: Converted to "Yes"/"No"
- **Null values**: Replaced with empty string or custom value

### Custom Transformations

```typescript
import { transformDataForExport } from './utils/dataTransformer';

const transformed = transformDataForExport(data, columns, {
    transformLookups: true,
    transformPicklists: true,
    formatDates: true,
    dateFormat: 'YYYY-MM-DD',
    formatNumbers: true,
    locale: 'en-US',
    nullValueReplacement: 'N/A',
    customTransformations: new Map([
        ['customField', (value) => value.toUpperCase()]
    ])
});
```

## Validation

### Pre-Export Validation

```typescript
import { validateExport } from './services/exportValidationService';

const validation = validateExport(data, columns, options);

if (!validation.valid) {
    console.error('Validation errors:', validation.errors);
    return;
}

if (validation.warnings.length > 0) {
    console.warn('Warnings:', validation.warnings);
}

console.log('Info:', validation.info);
```

### Validation Checks

- **Required fields**: Filename, format, entity name (for some formats)
- **File size limits**: Based on format
- **Record count limits**: Based on format
- **Filename validation**: Invalid characters, reserved names
- **Data validation**: Empty data, missing columns

## Large Dataset Handling

### Automatic Chunking

For datasets over 5,000 records, the system automatically:
- Processes data in chunks (default: 1,000 records)
- Shows progress indicator
- Allows cancellation
- Prevents browser freezing

### Chunk Size Recommendations

- **CSV/TSV**: 2,000 records per chunk
- **Excel**: 500 records per chunk
- **JSON**: 1,000 records per chunk
- **XML**: 800 records per chunk

### Performance Tips

1. **Use CSV for very large datasets** (>100,000 records)
2. **Limit columns** to only what's needed
3. **Export in batches** if possible
4. **Compress large files** after export
5. **Use streaming formats** (JSONL) for massive datasets

## Error Handling

### Common Errors

1. **File size exceeded**: Reduce record count or use CSV
2. **Invalid filename**: Remove special characters
3. **Missing required fields**: Provide all required options
4. **Browser memory limit**: Reduce chunk size or export fewer records

### Error Recovery

```typescript
try {
    await exportLargeDataset(data, columns, options);
} catch (error) {
    if (error.message === 'Export cancelled by user') {
        console.log('Export was cancelled');
    } else {
        console.error('Export failed:', error);
        // Show error to user
    }
}
```

## Best Practices

### 1. Choose the Right Format

- **Excel**: For formatted reports and analysis
- **CSV**: For large datasets and data import
- **JSON**: For API integration and web apps
- **XML**: For legacy system integration
- **FetchXML**: For query backup and sharing

### 2. Optimize Performance

- Select only needed columns
- Use appropriate chunk sizes
- Show progress for large exports
- Allow cancellation
- Validate before exporting

### 3. User Experience

- Provide clear export options
- Show estimated time for large exports
- Display progress indicator
- Allow format selection
- Provide helpful error messages

### 4. Data Quality

- Transform data appropriately
- Handle null values consistently
- Format dates and numbers properly
- Escape special characters
- Include metadata when helpful

## Examples

### Example 1: Simple CSV Export

```typescript
exportData(results, columns, {
    format: ExportFormat.CSV,
    filename: 'contacts_export',
    includeHeaders: true
});
```

### Example 2: Formatted Excel Report

```typescript
exportData(results, columns, {
    format: ExportFormat.Excel,
    filename: 'monthly_report',
    entityName: 'contact',
    includeHeaders: true,
    autoSizeColumns: true,
    includeQueryDetails: true,
    fetchXml: currentQuery
});
```

### Example 3: JSON with Metadata

```typescript
exportData(results, columns, {
    format: ExportFormat.JSON,
    filename: 'api_data',
    entityName: 'contact',
    prettyPrint: true,
    includeMetadata: true
});
```

### Example 4: Large Dataset with Progress

```typescript
const cancellationToken = createCancellationToken();

await exportLargeDataset(largeDataset, columns, {
    format: ExportFormat.CSV,
    filename: 'large_export',
    chunkSize: 2000,
    cancellationToken,
    onProgress: (progress) => {
        updateProgressBar(progress.percentage);
        updateStatusText(progress.status);
    }
});
```

## Troubleshooting

### Export is Slow

- Reduce chunk size
- Select fewer columns
- Use CSV instead of Excel
- Export in smaller batches

### File is Too Large

- Use CSV format
- Reduce number of columns
- Export in multiple files
- Compress the output

### Browser Crashes

- Reduce chunk size
- Close other tabs
- Use a different browser
- Export fewer records at once

### Special Characters Not Displaying

- Ensure UTF-8 encoding
- Include BOM for CSV
- Check file encoding in viewer
- Use proper escape sequences

## API Reference

See individual service files for detailed API documentation:

- [`unifiedExportService.ts`](../qa-web-app/src/services/unifiedExportService.ts)
- [`excelExportService.ts`](../qa-web-app/src/services/excelExportService.ts)
- [`csvExportService.ts`](../qa-web-app/src/services/csvExportService.ts)
- [`jsonExportService.ts`](../qa-web-app/src/services/jsonExportService.ts)
- [`xmlExportService.ts`](../qa-web-app/src/services/xmlExportService.ts)
- [`largeDatasetExportService.ts`](../qa-web-app/src/services/largeDatasetExportService.ts)
- [`exportValidationService.ts`](../qa-web-app/src/services/exportValidationService.ts)

## Made with Bob