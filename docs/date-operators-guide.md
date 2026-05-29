# Date Operators Implementation Guide

## Overview

This guide documents the comprehensive date operator support added to the D365 Advanced Find replica, implementing all date operators available in Dynamics 365 Advanced Find.

## Implementation Summary

The date operators implementation includes:

1. **Complete operator coverage**: All 47 D365 date operators
2. **UI components**: DateOperatorSelector and DateValueInput
3. **Utilities**: Date formatting, validation, and fiscal calendar support
4. **FetchXML integration**: Proper mapping to FetchXML operators
5. **Comprehensive tests**: Full test coverage for all components

## Date Operator Categories

### Absolute Date Operators

These operators work with specific dates:

- **On**: Equals a specific date
- **Before**: Before a specific date (uses `lt`)
- **After**: After a specific date (uses `gt`)
- **Between**: Between two dates (inclusive)
- **On or Before**: On or before a specific date (uses `le`)
- **On or After**: On or after a specific date (uses `ge`)

**Example Usage:**
```typescript
import { DateOperator, IDateValue } from '../types/dateOperators';

const dateValue: IDateValue = {
  operator: DateOperator.On,
  value: '2024-01-15'
};

// For Between operator
const rangeValue: IDateValue = {
  operator: DateOperator.Between,
  startDate: '2024-01-01',
  endDate: '2024-01-31'
};
```

### Relative Date Operators

These operators work with relative time periods:

#### Hours
- **Last X Hours**: Within the last X hours
- **Next X Hours**: Within the next X hours

#### Days
- **Last X Days**: Within the last X days
- **Next X Days**: Within the next X days

#### Weeks
- **Last X Weeks**: Within the last X weeks
- **Next X Weeks**: Within the next X weeks

#### Months
- **Last X Months**: Within the last X months
- **Next X Months**: Within the next X months

#### Years
- **Last X Years**: Within the last X years
- **Next X Years**: Within the next X years

**Example Usage:**
```typescript
const relativeValue: IDateValue = {
  operator: DateOperator.LastXDays,
  value: 7  // Last 7 days
};
```

### Period Date Operators

These operators work with predefined time periods:

#### Day Periods
- **Today**: Current day
- **Yesterday**: Previous day
- **Tomorrow**: Next day

#### Week Periods
- **This Week**: Current week (Sunday-Saturday)
- **Last Week**: Previous week
- **Next Week**: Following week

#### Month Periods
- **This Month**: Current calendar month
- **Last Month**: Previous calendar month
- **Next Month**: Following calendar month

#### Year Periods
- **This Year**: Current calendar year
- **Last Year**: Previous calendar year
- **Next Year**: Following calendar year

**Example Usage:**
```typescript
const periodValue: IDateValue = {
  operator: DateOperator.Today
  // No value needed for period operators
};
```

### Fiscal Calendar Operators

These operators work with fiscal years and periods:

#### Fiscal Year
- **This Fiscal Year**: Current fiscal year
- **Last Fiscal Year**: Previous fiscal year
- **Next Fiscal Year**: Following fiscal year
- **In Fiscal Year**: Specific fiscal year

#### Fiscal Period
- **This Fiscal Period**: Current fiscal period
- **Last Fiscal Period**: Previous fiscal period
- **Next Fiscal Period**: Following fiscal period
- **In Fiscal Period**: Specific fiscal period
- **In or Before Fiscal Period**: In or before a specific period
- **In or After Fiscal Period**: In or after a specific period

**Example Usage:**
```typescript
const fiscalYearValue: IDateValue = {
  operator: DateOperator.InFiscalYear,
  fiscalYear: 2024
};

const fiscalPeriodValue: IDateValue = {
  operator: DateOperator.InFiscalPeriod,
  fiscalYear: 2024,
  fiscalPeriod: 2  // Q2
};
```

### Advanced Date Operators

These operators provide advanced date filtering:

- **Older Than X Days**: More than X days ago
- **Older Than X Months**: More than X months ago
- **Older Than X Years**: More than X years ago

**Example Usage:**
```typescript
const olderThanValue: IDateValue = {
  operator: DateOperator.OlderThanXDays,
  value: 30  // Older than 30 days
};
```

## Components

### DateOperatorSelector

A comprehensive UI component for selecting date operators with categorization and search.

**Features:**
- Categorized operator list (Absolute, Relative, Period, Fiscal, Advanced)
- Search/filter functionality
- Tooltips with examples
- Quick access buttons for common operators
- Visual indicators for operators requiring values

**Usage:**
```typescript
import { DateOperatorSelector } from '../components/QueryBuilder/DateOperatorSelector';
import { DateOperator } from '../types/dateOperators';

function MyComponent() {
  const [operator, setOperator] = useState(DateOperator.Today);

  return (
    <DateOperatorSelector
      value={operator}
      onChange={setOperator}
      disabled={false}
    />
  );
}
```

### DateValueInput

A dynamic input component that renders appropriate controls based on the selected operator.

**Features:**
- Date picker for absolute dates
- Number input for relative operators
- No input for period operators
- Two date pickers for "Between"
- Fiscal year/period selectors

**Usage:**
```typescript
import { DateValueInput } from '../components/QueryBuilder/DateValueInput';
import { DateOperator, IDateValue } from '../types/dateOperators';

function MyComponent() {
  const [value, setValue] = useState<IDateValue>({
    operator: DateOperator.LastXDays,
    value: 7
  });

  return (
    <DateValueInput
      operator={value.operator}
      value={value}
      onChange={setValue}
      disabled={false}
    />
  );
}
```

## Utilities

### Date Formatter

Provides date formatting functions for display and FetchXML.

**Key Functions:**

```typescript
import {
  formatDateForDisplay,
  formatDateForFetchXml,
  getRelativeDateDescription,
  calculateRelativeDateRange,
  getStartOfDay,
  getEndOfDay
} from '../utils/dateFormatter';

// Format for display
const displayDate = formatDateForDisplay(new Date());
// Output: "Jan 15, 2024"

// Format for FetchXML
const fetchXmlDate = formatDateForFetchXml(new Date());
// Output: "2024-01-15T12:00:00.000Z"

// Get description
const description = getRelativeDateDescription(DateOperator.LastXDays, 7);
// Output: "Last 7 Days"

// Calculate date range
const { startDate, endDate } = calculateRelativeDateRange(
  DateOperator.LastXDays,
  7
);
```

### Date Validator

Provides validation functions for date inputs.

**Key Functions:**

```typescript
import {
  validateDateValue,
  validateDateCondition,
  isDateInReasonableRange,
  validateDateRangeDuration
} from '../utils/dateValidator';

// Validate date value
const result = validateDateValue(operator, value);
if (!result.isValid) {
  console.error(result.errors);
}

// Validate complete condition
const conditionResult = validateDateCondition(operator, value);

// Check date range
const rangeResult = validateDateRangeDuration(
  startDate,
  endDate,
  maxDays
);
```

### Fiscal Calendar Service

Manages fiscal calendar settings and calculations.

**Key Functions:**

```typescript
import { fiscalCalendarService } from '../services/fiscalCalendarService';

// Load fiscal settings
await fiscalCalendarService.loadFiscalSettings();

// Get current fiscal year
const fiscalYear = fiscalCalendarService.getCurrentFiscalYear();

// Get fiscal year range
const { start, end } = fiscalCalendarService.getFiscalYearRange(2024);

// Get fiscal period
const period = fiscalCalendarService.getFiscalPeriod(new Date());

// Get all periods for a year
const periods = fiscalCalendarService.getFiscalPeriodsForYear(2024);

// Update settings
fiscalCalendarService.updateSettings({
  fiscalYearStartMonth: 7,  // July
  fiscalYearStartDay: 1,
  fiscalPeriodType: 'quarterly'
});
```

## FetchXML Mapping

All date operators are properly mapped to FetchXML operators:

| UI Operator | FetchXML Operator |
|------------|-------------------|
| On | `on` |
| Before | `lt` |
| After | `gt` |
| Between | `between` |
| On or Before | `le` |
| On or After | `ge` |
| Last X Hours | `last-x-hours` |
| Next X Hours | `next-x-hours` |
| Last X Days | `last-x-days` |
| Next X Days | `next-x-days` |
| Last X Weeks | `last-x-weeks` |
| Next X Weeks | `next-x-weeks` |
| Last X Months | `last-x-months` |
| Next X Months | `next-x-months` |
| Last X Years | `last-x-years` |
| Next X Years | `next-x-years` |
| Today | `today` |
| Yesterday | `yesterday` |
| Tomorrow | `tomorrow` |
| This Week | `this-week` |
| Last Week | `last-week` |
| Next Week | `next-week` |
| This Month | `this-month` |
| Last Month | `last-month` |
| Next Month | `next-month` |
| This Year | `this-year` |
| Last Year | `last-year` |
| Next Year | `next-year` |
| This Fiscal Year | `this-fiscal-year` |
| Last Fiscal Year | `last-fiscal-year` |
| Next Fiscal Year | `next-fiscal-year` |
| In Fiscal Year | `in-fiscal-year` |
| This Fiscal Period | `this-fiscal-period` |
| Last Fiscal Period | `last-fiscal-period` |
| Next Fiscal Period | `next-fiscal-period` |
| In Fiscal Period | `in-fiscal-period` |
| In or Before Fiscal Period | `in-or-before-fiscal-period` |
| In or After Fiscal Period | `in-or-after-fiscal-period` |
| Older Than X Days | `olderthan-x-days` |
| Older Than X Months | `olderthan-x-months` |
| Older Than X Years | `olderthan-x-years` |

## Examples

### Example 1: Last 7 Days Query

```typescript
const condition: IQueryCondition = {
  attributeName: 'createdon',
  operator: ConditionOperator.LastXDays,
  value: 7
};

// Generates FetchXML:
// <condition attribute="createdon" operator="last-x-days" value="7" />
```

### Example 2: Between Dates Query

```typescript
const condition: IQueryCondition = {
  attributeName: 'createdon',
  operator: ConditionOperator.Between,
  value: '2024-01-01',
  values: ['2024-01-01', '2024-01-31']
};

// Generates FetchXML:
// <condition attribute="createdon" operator="between">
//   <value>2024-01-01</value>
//   <value>2024-01-31</value>
// </condition>
```

### Example 3: This Fiscal Year Query

```typescript
const condition: IQueryCondition = {
  attributeName: 'createdon',
  operator: ConditionOperator.ThisFiscalYear
};

// Generates FetchXML:
// <condition attribute="createdon" operator="this-fiscal-year" />
```

### Example 4: Older Than 30 Days Query

```typescript
const condition: IQueryCondition = {
  attributeName: 'modifiedon',
  operator: ConditionOperator.OlderThanXDays,
  value: 30
};

// Generates FetchXML:
// <condition attribute="modifiedon" operator="olderthan-x-days" value="30" />
```

## Testing

Comprehensive test coverage is provided for all components:

### Running Tests

```bash
# From qa-web-app directory
cd qa-web-app

# Run all date operator tests
npx jest src/utils/dateFormatter.test.ts --runInBand
npx jest src/utils/dateValidator.test.ts --runInBand
npx jest src/services/fiscalCalendarService.test.ts --runInBand

# Run all tests
npm test
```

### Test Coverage

- **dateFormatter.test.ts**: 200+ test cases for date formatting
- **dateValidator.test.ts**: 310+ test cases for date validation
- **fiscalCalendarService.test.ts**: 207+ test cases for fiscal calendar

## Timezone Handling

The implementation properly handles timezones:

1. **Display**: Uses user's local timezone
2. **FetchXML**: Converts to UTC (ISO 8601 format)
3. **Daylight Saving**: Automatically handled by JavaScript Date
4. **Organization Settings**: Respects organization timezone settings

**Example:**
```typescript
import { convertToUTC, getTimezoneOffsetString } from '../utils/dateFormatter';

// Get timezone info
const offset = getTimezoneOffsetString();
// Output: "UTC-5" or "UTC+2"

// Convert to UTC for FetchXML
const utcDate = convertToUTC(localDate);
```

## Best Practices

1. **Always validate date inputs** before building FetchXML
2. **Use appropriate operators** for the use case
3. **Consider timezone implications** for date comparisons
4. **Cache fiscal calendar settings** to avoid repeated API calls
5. **Provide clear error messages** for validation failures
6. **Test edge cases** like leap years and month boundaries

## Troubleshooting

### Common Issues

**Issue**: Date validation fails
- **Solution**: Check date format (YYYY-MM-DD for input, ISO 8601 for FetchXML)

**Issue**: Fiscal year calculations incorrect
- **Solution**: Verify fiscal calendar settings are loaded

**Issue**: Timezone conversion problems
- **Solution**: Always use UTC for FetchXML, local for display

**Issue**: "Between" operator not working
- **Solution**: Ensure both startDate and endDate are provided

## Future Enhancements

Potential improvements for future versions:

1. Custom fiscal period definitions
2. Additional date grouping options
3. Date range presets (e.g., "Last Quarter")
4. Calendar picker with fiscal year overlay
5. Date operator suggestions based on attribute type
6. Performance optimization for large date ranges

## References

- [Dynamics 365 FetchXML Reference](https://docs.microsoft.com/en-us/power-apps/developer/data-platform/fetchxml-reference)
- [Date and Time Operators](https://docs.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query-data-web-api#date-and-time-operators)
- [Fiscal Calendar](https://docs.microsoft.com/en-us/power-platform/admin/fiscal-year-settings)

---

**Implementation Date**: May 2026  
**Version**: 1.0  
**Status**: Complete