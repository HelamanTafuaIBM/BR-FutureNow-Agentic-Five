# Advanced Find Control

Power Apps Component Framework control scaffold for a role-based Advanced Find experience in Dynamics 365.

## Prerequisites

- Node.js 18+
- npm
- Microsoft Power Platform CLI (`pac`)

## Project Structure

- `AdvancedFind/` - PCF control manifest and entry files
- `src/components` - React components
- `src/services` - Service layer
- `src/types` - TypeScript types and interfaces
- `src/utils` - Shared utilities
- `src/hooks` - Custom React hooks
- `src/context` - React context providers
- `src/mocks` - Mock data and mock services
- `src/dev` - Development harness
- `src/config` - Environment configuration

## Scripts

- `npm run build` - Build the PCF control
- `npm run start` - Start local PCF harness
- `npm run watch` - Start build watcher
- `npm run lint` - Run ESLint
- `npm run format` - Run Prettier
- `npm run test` - Run Jest tests in band

## Setup

1. Install dependencies:
   `npm install`
2. Refresh generated manifest types if needed:
   `npm run refreshTypes`
3. Start the local harness:
   `npm run start`
4. Build for packaging:
   `npm run build`

## Saved Queries and Templates

Prompt 18 introduces local-storage-backed saved query workflows for the Advanced Find experience.

### Included capabilities

- Save the current query with name, description, category, visibility, and template flags
- Load saved or template queries through a searchable dialog
- Seed built-in templates on startup:
  - Active Clients
  - Appointments This Week
  - Overdue Work Orders
  - Top 10 Clients by Revenue
  - Recent Payments
- Track recent query history and rerun or save previous executions
- Validate loaded queries against currently available entity metadata
- Import/export saved queries as versioned JSON payloads

### Storage model

- Primary implementation in this slice uses browser `localStorage`
- Service abstraction lives in `src/services/queryStorageService.ts`
- Storage service keeps an in-memory fallback for non-browser test scenarios
- Built-in templates are ensured during shell initialization and merged with saved content

### Import/export notes

- Import/export helpers live in `src/utils/queryImportExport.ts`
- Export format includes:
  - `version`
  - `exportedOn`
  - `queries`
- Current supported version is `1.0.0`
- Imported payloads are validated before restoration

### Testing

Run targeted tests from the PCF app directory:

- `cd qa-web-app && npx jest src/services/queryStorageService.test.ts --runInBand`
- `cd qa-web-app && npx jest src/utils/queryImportExport.test.ts --runInBand`

## Notes

This scaffold was initialized with `pac pcf init` and prepared for the remaining foundation prompts in `docs/prompt-series-foundation.md`.