#!/usr/bin/env python3
"""
Convert Excel schema file to JSON-LD format
Specifically designed for brcicls_Schema.xlsx structure
Processes all sheets and uses sheet names as table names
"""

import pandas as pd
import json
from pathlib import Path
from typing import Dict, List, Any

def read_excel_all_sheets(file_path: str) -> Dict[str, pd.DataFrame]:
    """Read all sheets from the Excel file and return a dictionary of DataFrames"""
    try:
        xl_file = pd.ExcelFile(file_path)
        sheets = {}
        for sheet_name in xl_file.sheet_names:
            sheets[sheet_name] = pd.read_excel(file_path, sheet_name=sheet_name)
        print(f"[OK] Successfully read Excel file")
        print(f"  Found {len(sheets)} sheets")
        return sheets
    except Exception as e:
        print(f"[ERROR] Error reading Excel file: {e}")
        raise

def convert_sheet_to_jsonld(sheet_name: str, df: pd.DataFrame) -> Dict[str, Any]:
    """
    Convert a single sheet DataFrame to JSON-LD format
    Creates a schema.org-compatible structure for data schema definitions
    """
    
    # Create a table definition
    table_def = {
        "@id": f"https://example.org/brcicls/table/{sheet_name.replace(' ', '_')}",
        "@type": "Dataset",
        "name": sheet_name,
        "description": f"Schema definition for {sheet_name} table",
        "variableMeasured": []
    }
    
    # Convert each row to a PropertyValue object
    for idx, row in df.iterrows():
        # Create property definition
        property_def = {
            "@type": "PropertyValue",
            "propertyID": str(row['Column_Name']) if pd.notna(row['Column_Name']) else f"property_{idx}",
            "name": str(row['Column_Name']) if pd.notna(row['Column_Name']) else None,
        }
        
        # Add display name if available
        if pd.notna(row['Column_Display_Name']):
            property_def["alternateName"] = str(row['Column_Display_Name'])
        
        # Add data type
        if pd.notna(row['Column_Type']):
            property_def["dataType"] = str(row['Column_Type'])
        
        # Add requirement level
        if pd.notna(row['Requirement_Level']):
            requirement = str(row['Requirement_Level'])
            property_def["valueRequired"] = requirement == "Business Required"
            property_def["requirementLevel"] = requirement
        
        # Add notes/description
        if pd.notna(row['Notes']):
            property_def["description"] = str(row['Notes'])
        
        table_def["variableMeasured"].append(property_def)
    
    return table_def

def convert_to_jsonld(sheets: Dict[str, pd.DataFrame]) -> Dict[str, Any]:
    """
    Convert all sheets to JSON-LD format
    """
    
    # Initialize JSON-LD structure with schema.org context
    jsonld = {
        "@context": {
            "@vocab": "https://schema.org/",
            "brcicls": "https://example.org/brcicls/",
            "columnName": "name",
            "columnDisplayName": "alternateName",
            "columnType": "dataType",
            "requirementLevel": "valueRequired",
            "notes": "description",
            "tableName": "name"
        },
        "@id": "https://example.org/brcicls/schema",
        "@type": "DataCatalog",
        "name": "BRCICLS Schema",
        "description": "Schema definition for BRCICLS data structure",
        "dataset": []
    }
    
    # Process each sheet
    for sheet_name, df in sheets.items():
        print(f"  Processing sheet: {sheet_name} ({len(df)} rows)")
        table_def = convert_sheet_to_jsonld(sheet_name, df)
        jsonld["dataset"].append(table_def)
    
    return jsonld

def save_jsonld(jsonld: Dict[str, Any], output_path: str):
    """Save JSON-LD to file"""
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(jsonld, f, indent=2, ensure_ascii=False)
    print(f"[OK] JSON-LD saved to: {output_path}")

def main():
    # Input file path
    input_file = r"C:\Users\2J7351897\Downloads\brcicls_Schema.xlsx"
    
    # Output file path (in current workspace)
    output_file = "brcicls_schema.jsonld"
    
    print("=" * 60)
    print("XLSX to JSON-LD Converter")
    print("=" * 60)
    print(f"\nInput:  {input_file}")
    print(f"Output: {output_file}\n")
    
    # Read all sheets from Excel file
    sheets = read_excel_all_sheets(input_file)
    
    # Convert to JSON-LD
    print("\n[OK] Converting to JSON-LD format...")
    jsonld = convert_to_jsonld(sheets)
    
    # Save output
    total_properties = sum(len(dataset['variableMeasured']) for dataset in jsonld['dataset'])
    print(f"[OK] Generated {len(jsonld['dataset'])} tables with {total_properties} total properties")
    save_jsonld(jsonld, output_file)
    
    print("\n" + "=" * 60)
    print("Conversion complete!")
    print("=" * 60)

if __name__ == "__main__":
    main()

# Made with Bob
