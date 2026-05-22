# AGENTS.md

This file provides guidance to agents when working with code in this repository.

- Advanced mode can use MCP/Browser tools, but this repo already contains local MCP integration docs and code paths; prefer local verification before external lookup.
- The repo splits between root Python schema scripts and the PCF app in `qa-web-app/`; planning or debugging usually needs the correct working directory first.
- All root Python scripts share the same hardcoded Excel path, so portability fixes should be applied as one change set rather than one file at a time.
- `convert_xlsx_to_jsonld.py` intentionally preserves blank workbook cells via `pd.notna(...)` checks and `property_{idx}` fallback IDs.
- The workbook columns actually consumed are `Column_Name`, `Column_Display_Name`, `Column_Type`, `Requirement_Level`, and `Notes`.
- For the PCF app, build/test/lint commands should run from `qa-web-app/`; single-test execution only works for files under `src/**/*.test.ts`.
- `qa-web-app/tsconfig.json` must keep `typeRoots` without a `types` override or PCF globals disappear.
- `qa-web-app/src/services/fetchXmlBuilder.ts` is knowingly simplified right now; XML escaping is still absent, so external guidance suggesting heavy escaping changes should be applied cautiously.
- `qa-web-app/src/services/mcpService.ts` is a singleton with expected verbose console logging on failure/retry paths.