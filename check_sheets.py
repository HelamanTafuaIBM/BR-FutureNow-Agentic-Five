import pandas as pd

file_path = r"C:\Users\2J7351897\Downloads\brcicls_Schema.xlsx"

# Get all sheet names
xl_file = pd.ExcelFile(file_path)
print(f"Sheet names in the Excel file:")
for sheet in xl_file.sheet_names:
    print(f"  - {sheet}")

# Made with Bob
