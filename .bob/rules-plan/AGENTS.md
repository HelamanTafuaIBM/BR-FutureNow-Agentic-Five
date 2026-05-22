# AGENTS.md

Non-obvious planning considerations for this codebase.

## Python Scripts

- Portability plans must update all three scripts together (shared hardcoded path + undocumented dependencies)
- Schema output is semantic-web JSON-LD, not SQL export; don't plan SQL-style transformations
- Blank cell preservation via `pd.notna(...)` is intentional; verify workbook semantics before removing

## PCF Architecture

- `tsconfig.json` include paths (`AdvancedFind/**/*` + `src/**/*`) are build-critical; narrowing breaks PCF
- Tests outside `qa-web-app/src/` are silently ignored by Jest (roots on `src/`)
- `mcpService.ts` singleton and `fetchXmlBuilder.ts` simplicity are architectural constraints, not temporary