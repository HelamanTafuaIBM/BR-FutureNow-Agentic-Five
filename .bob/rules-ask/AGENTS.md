# AGENTS.md

This file provides guidance to agents when working with code in this repository.

- This repo is no longer just Excel-to-JSON-LD scripts: `qa-web-app/` is now an active PCF app, so answers should separate root Python behavior from the Advanced Find control.
- `test_excel.py` looks like a test but is only a diagnostic reader for the hardcoded workbook path; do not describe it as automated test coverage.
- The generated schema file `brcicls_schema.jsonld` is the canonical local example of the converter output format: Schema.org `DataCatalog` containing `Dataset` and `PropertyValue` entries.
- Null-like entries such as `property_9` in the JSON-LD are intentional fallout from blank workbook rows/cells, matching the converter’s `property_{idx}` fallback behavior.
- The business domain visible in the schema is a lawncare/service-marketplace flow across Clients, Pros, appointments/service appointments, work orders, and payments.
- For the PCF app, the actual control entry point is `qa-web-app/AdvancedFind/index.ts`, while most implementation code lives under `qa-web-app/src/**`.
- Any answer about tests should mention that Jest only discovers `qa-web-app/src/**/*.test.ts`.