import pandas as pd
import sys

try:
    print("Reading Excel file...")
    df = pd.read_excel(r"C:\Users\2J7351897\Downloads\brcicls_Schema.xlsx")
    print(f"Success! Found {len(df)} rows and {len(df.columns)} columns")
    print(f"\nColumns: {list(df.columns)}")
    print(f"\nFirst 5 rows:")
    print(df.head())
    print(f"\nData types:")
    print(df.dtypes)
except Exception as e:
    print(f"Error: {e}")
    sys.exit(1)

# Made with Bob
