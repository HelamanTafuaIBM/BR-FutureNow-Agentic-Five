# AGENTS.md

This file provides guidance to agents when working with code in this repository.

- Code mode has no MCP/Browser access; use local files/commands only.
- There are two codepaths with different workflows: root Python scripts and the PCF app under `qa-web-app/`.
- Root Python work is not package-managed; `test_excel.py` is a diagnostic script, not pytest, and all three Python scripts share the same hardcoded Excel path that should be fixed together.
- In `convert_xlsx_to_jsonld.py`, preserve the `pd.notna(...)` guards and `property_{idx}` fallback behavior; those placeholders are intentional for blank Excel rows/cells.
- The converter only reads `Column_Name`, `Column_Display_Name`, `Column_Type`, `Requirement_Level`, and `Notes`; do not “normalize” to older column names without checking the workbook.
- For PCF work, run commands from `qa-web-app/`; single Jest files must be under `src/` and are best run with `npx jest src/services/<file>.test.ts --runInBand`.
- Keep `qa-web-app/tsconfig.json` using `typeRoots` without a `types` override, or `ComponentFramework` globals disappear during build.
- `qa-web-app/src/services/fetchXmlBuilder.ts` is intentionally simplified right now: validation is lightweight and XML escaping is not restored, so quote-heavy edits there are high risk.
- `qa-web-app/src/services/mcpService.ts` is a singleton; tests rely on cache invalidation and still emit expected console error noise on failure paths.