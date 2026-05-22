# AGENTS.md

Non-obvious project-specific information for agents working with this codebase.

## Python Scripts (Root Directory)

- `test_excel.py` is NOT pytest despite the name; it's a diagnostic script
- No `requirements.txt` exists; pandas/openpyxl are undocumented dependencies
- All three scripts hardcode `C:\Users\2J7351897\Downloads\brcicls_Schema.xlsx`; portability fixes must update all three together
- Blank Excel cells are intentionally preserved via `pd.notna(...)` guards and `property_{idx}` fallback IDs
- Output is semantic-web JSON-LD (`DataCatalog`/`Dataset`/`PropertyValue`), not SQL schema

## PCF App (qa-web-app/)

- Commands run from `qa-web-app/` directory, not root
- Entry point is `AdvancedFind/index.ts` (not typical `src/index.ts`)
- Build output goes to `./out/controls` (non-standard location per `pcfconfig.json`)
- Jest tests require `--runInBand` flag: `npx jest path/to/test.ts --runInBand`
- Jest only finds tests in `qa-web-app/src/**/*.test.ts` (roots on `src/`); tests outside `src/` are silently ignored
- `tsconfig.json` must include both `AdvancedFind/**/*` and `src/**/*`; narrowing breaks PCF build
- No `types` override allowed in `tsconfig.json`; relies on `typeRoots` only for PCF globals
- `noUnusedLocals`/`noUnusedParameters` disabled despite strict mode
- ESLint allows `ComponentFramework` global and disables `react/react-in-jsx-scope`

## Service Layer Gotchas

- `fetchXmlBuilder.ts` has hardcoded 3-level nesting depth limit (throws at depth > 3)
- `xmlFormatter.ts` escapes XML characters, but `fetchXmlBuilder.ts` doesn't restore them yet
- `mcpService.ts` is singleton with verbose `[MCP]` console logging even in production
- MCP tests print `[MCP] Error...` to console while still passing assertions (expected behavior)