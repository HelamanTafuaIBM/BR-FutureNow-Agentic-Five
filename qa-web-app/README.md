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

## Setup

1. Install dependencies:
   `npm install`
2. Refresh generated manifest types if needed:
   `npm run refreshTypes`
3. Start the local harness:
   `npm run start`
4. Build for packaging:
   `npm run build`

## Notes

This scaffold was initialized with `pac pcf init` and prepared for the remaining foundation prompts in `docs/prompt-series-foundation.md`.