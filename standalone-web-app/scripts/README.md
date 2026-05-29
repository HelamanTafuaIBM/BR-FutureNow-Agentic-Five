# Mock Data Generation Scripts

This directory contains scripts for generating realistic sample data for testing and development.

## generateSampleData.js

Generates 500 sample records for each entity (clients, appointments, payments) with realistic, varied data.

### Usage

```bash
node standalone-web-app/scripts/generateSampleData.js
```

### What it generates

- **500 Clients**: Realistic names, emails, phone numbers, and cities
- **500 Appointments**: Service appointments linked to clients with dates, prices, and statuses
- **500 Payments**: Payment records linked to appointments with amounts and transaction details

### Output

The script generates JSON files in `qa-web-app/src/mocks/sampleData/`:
- `clients.json`
- `appointments.json`
- `payments.json`

These files are automatically imported by:
- `qa-web-app/src/mocks/mockData.ts` (for PCF app)
- `standalone-web-app/src/generateMockData.ts` (for standalone app)

### Data Characteristics

**Clients:**
- Diverse first and last names from a pool of 200 names
- Realistic email addresses with various formats
- Phone numbers in 555-XXXX format
- 50+ Texas cities

**Appointments:**
- Service dates spanning 2025-2026
- Service prices ranging from $50-$500
- Payment statuses: Pending, Paid, Overdue
- 28 different service types (plumbing, electrical, HVAC, etc.)
- Service durations from 30 minutes to 8 hours

**Payments:**
- Payment amounts from $25-$500
- 70% fully paid, 30% with remaining balance
- Payment methods: Cash, Credit Card, Check, Bank Transfer
- Unique transaction IDs
- Linked to appointments

### Regenerating Data

To regenerate the sample data with new random values:

```bash
node standalone-web-app/scripts/generateSampleData.js
```

This will overwrite the existing JSON files with new data.

## Integration

The generated data is used by:

1. **QA Web App (PCF)**: Imported via `mockData.ts` for testing the PCF control
2. **Standalone Web App**: Imported via `generateMockData.ts` for the standalone SPA

Both applications share the same data structure, ensuring consistency across testing environments.

## Made with Bob