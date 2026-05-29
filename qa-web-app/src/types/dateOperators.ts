/**
 * Date Operator Types for D365 Advanced Find
 * Comprehensive support for all D365 date operators
 */

/**
 * Date operator categories for UI organization
 */
export enum DateOperatorCategory {
  Absolute = 'absolute',
  Relative = 'relative',
  Period = 'period',
  Fiscal = 'fiscal',
  Advanced = 'advanced'
}

/**
 * All supported date operators matching D365 Advanced Find
 */
export enum DateOperator {
  // Absolute operators
  On = 'on',
  Before = 'before',
  After = 'after',
  Between = 'between',
  OnOrBefore = 'on-or-before',
  OnOrAfter = 'on-or-after',
  
  // Relative - Hours
  LastXHours = 'last-x-hours',
  NextXHours = 'next-x-hours',
  
  // Relative - Days
  LastXDays = 'last-x-days',
  NextXDays = 'next-x-days',
  
  // Relative - Weeks
  LastXWeeks = 'last-x-weeks',
  NextXWeeks = 'next-x-weeks',
  
  // Relative - Months
  LastXMonths = 'last-x-months',
  NextXMonths = 'next-x-months',
  
  // Relative - Years
  LastXYears = 'last-x-years',
  NextXYears = 'next-x-years',
  
  // Period - Day
  Today = 'today',
  Yesterday = 'yesterday',
  Tomorrow = 'tomorrow',
  
  // Period - Week
  ThisWeek = 'this-week',
  LastWeek = 'last-week',
  NextWeek = 'next-week',
  
  // Period - Month
  ThisMonth = 'this-month',
  LastMonth = 'last-month',
  NextMonth = 'next-month',
  
  // Period - Year
  ThisYear = 'this-year',
  LastYear = 'last-year',
  NextYear = 'next-year',
  
  // Fiscal - Year
  ThisFiscalYear = 'this-fiscal-year',
  LastFiscalYear = 'last-fiscal-year',
  NextFiscalYear = 'next-fiscal-year',
  InFiscalYear = 'in-fiscal-year',
  
  // Fiscal - Period
  ThisFiscalPeriod = 'this-fiscal-period',
  LastFiscalPeriod = 'last-fiscal-period',
  NextFiscalPeriod = 'next-fiscal-period',
  InFiscalPeriod = 'in-fiscal-period',
  InOrBeforeFiscalPeriod = 'in-or-before-fiscal-period',
  InOrAfterFiscalPeriod = 'in-or-after-fiscal-period',
  
  // Advanced
  OlderThanXDays = 'olderthan-x-days',
  OlderThanXMonths = 'olderthan-x-months',
  OlderThanXYears = 'olderthan-x-years'
}

/**
 * Input type required for each operator
 */
export enum DateInputType {
  None = 'none',           // No input needed (e.g., "Today")
  SingleDate = 'single',   // One date picker
  DateRange = 'range',     // Two date pickers
  Number = 'number',       // Number input (e.g., "Last X Days")
  FiscalYear = 'fiscal-year',
  FiscalPeriod = 'fiscal-period'
}

/**
 * Date operator metadata for UI display and behavior
 */
export interface IDateOperatorMetadata {
  operator: DateOperator;
  category: DateOperatorCategory;
  displayName: string;
  description: string;
  inputType: DateInputType;
  fetchXmlOperator: string;
  example: string;
  requiresValue: boolean;
  minValue?: number;
  maxValue?: number;
}

/**
 * Date condition value structure
 */
export interface IDateValue {
  operator: DateOperator;
  value?: string | number;      // Single date or number
  startDate?: string;            // For "between"
  endDate?: string;              // For "between"
  fiscalYear?: number;           // For fiscal operators
  fiscalPeriod?: number;         // For fiscal period operators
}

/**
 * Fiscal calendar settings
 */
export interface IFiscalCalendarSettings {
  fiscalYearStartMonth: number;  // 1-12
  fiscalYearStartDay: number;    // 1-31
  fiscalPeriodType: 'monthly' | 'quarterly' | 'custom';
  periodsPerYear: number;
  customPeriods?: IFiscalPeriod[];
}

/**
 * Fiscal period definition
 */
export interface IFiscalPeriod {
  periodNumber: number;
  startMonth: number;
  startDay: number;
  endMonth: number;
  endDay: number;
  name: string;
}

/**
 * Complete metadata for all date operators
 */
export const DATE_OPERATOR_METADATA: Record<DateOperator, IDateOperatorMetadata> = {
  // Absolute operators
  [DateOperator.On]: {
    operator: DateOperator.On,
    category: DateOperatorCategory.Absolute,
    displayName: 'On',
    description: 'Equals the specified date',
    inputType: DateInputType.SingleDate,
    fetchXmlOperator: 'on',
    example: 'Created On = 1/15/2024',
    requiresValue: true
  },
  [DateOperator.Before]: {
    operator: DateOperator.Before,
    category: DateOperatorCategory.Absolute,
    displayName: 'Before',
    description: 'Before the specified date',
    inputType: DateInputType.SingleDate,
    fetchXmlOperator: 'lt',
    example: 'Created On < 1/15/2024',
    requiresValue: true
  },
  [DateOperator.After]: {
    operator: DateOperator.After,
    category: DateOperatorCategory.Absolute,
    displayName: 'After',
    description: 'After the specified date',
    inputType: DateInputType.SingleDate,
    fetchXmlOperator: 'gt',
    example: 'Created On > 1/15/2024',
    requiresValue: true
  },
  [DateOperator.Between]: {
    operator: DateOperator.Between,
    category: DateOperatorCategory.Absolute,
    displayName: 'Between',
    description: 'Between two dates (inclusive)',
    inputType: DateInputType.DateRange,
    fetchXmlOperator: 'between',
    example: 'Created On between 1/1/2024 and 1/31/2024',
    requiresValue: true
  },
  [DateOperator.OnOrBefore]: {
    operator: DateOperator.OnOrBefore,
    category: DateOperatorCategory.Absolute,
    displayName: 'On or Before',
    description: 'On or before the specified date',
    inputType: DateInputType.SingleDate,
    fetchXmlOperator: 'le',
    example: 'Created On <= 1/15/2024',
    requiresValue: true
  },
  [DateOperator.OnOrAfter]: {
    operator: DateOperator.OnOrAfter,
    category: DateOperatorCategory.Absolute,
    displayName: 'On or After',
    description: 'On or after the specified date',
    inputType: DateInputType.SingleDate,
    fetchXmlOperator: 'ge',
    example: 'Created On >= 1/15/2024',
    requiresValue: true
  },
  
  // Relative - Hours
  [DateOperator.LastXHours]: {
    operator: DateOperator.LastXHours,
    category: DateOperatorCategory.Relative,
    displayName: 'Last X Hours',
    description: 'Within the last X hours',
    inputType: DateInputType.Number,
    fetchXmlOperator: 'last-x-hours',
    example: 'Last 24 Hours',
    requiresValue: true,
    minValue: 1,
    maxValue: 8760 // 365 days
  },
  [DateOperator.NextXHours]: {
    operator: DateOperator.NextXHours,
    category: DateOperatorCategory.Relative,
    displayName: 'Next X Hours',
    description: 'Within the next X hours',
    inputType: DateInputType.Number,
    fetchXmlOperator: 'next-x-hours',
    example: 'Next 24 Hours',
    requiresValue: true,
    minValue: 1,
    maxValue: 8760
  },
  
  // Relative - Days
  [DateOperator.LastXDays]: {
    operator: DateOperator.LastXDays,
    category: DateOperatorCategory.Relative,
    displayName: 'Last X Days',
    description: 'Within the last X days',
    inputType: DateInputType.Number,
    fetchXmlOperator: 'last-x-days',
    example: 'Last 7 Days',
    requiresValue: true,
    minValue: 1,
    maxValue: 3650 // ~10 years
  },
  [DateOperator.NextXDays]: {
    operator: DateOperator.NextXDays,
    category: DateOperatorCategory.Relative,
    displayName: 'Next X Days',
    description: 'Within the next X days',
    inputType: DateInputType.Number,
    fetchXmlOperator: 'next-x-days',
    example: 'Next 7 Days',
    requiresValue: true,
    minValue: 1,
    maxValue: 3650
  },
  
  // Relative - Weeks
  [DateOperator.LastXWeeks]: {
    operator: DateOperator.LastXWeeks,
    category: DateOperatorCategory.Relative,
    displayName: 'Last X Weeks',
    description: 'Within the last X weeks',
    inputType: DateInputType.Number,
    fetchXmlOperator: 'last-x-weeks',
    example: 'Last 4 Weeks',
    requiresValue: true,
    minValue: 1,
    maxValue: 520 // ~10 years
  },
  [DateOperator.NextXWeeks]: {
    operator: DateOperator.NextXWeeks,
    category: DateOperatorCategory.Relative,
    displayName: 'Next X Weeks',
    description: 'Within the next X weeks',
    inputType: DateInputType.Number,
    fetchXmlOperator: 'next-x-weeks',
    example: 'Next 4 Weeks',
    requiresValue: true,
    minValue: 1,
    maxValue: 520
  },
  
  // Relative - Months
  [DateOperator.LastXMonths]: {
    operator: DateOperator.LastXMonths,
    category: DateOperatorCategory.Relative,
    displayName: 'Last X Months',
    description: 'Within the last X months',
    inputType: DateInputType.Number,
    fetchXmlOperator: 'last-x-months',
    example: 'Last 3 Months',
    requiresValue: true,
    minValue: 1,
    maxValue: 120 // 10 years
  },
  [DateOperator.NextXMonths]: {
    operator: DateOperator.NextXMonths,
    category: DateOperatorCategory.Relative,
    displayName: 'Next X Months',
    description: 'Within the next X months',
    inputType: DateInputType.Number,
    fetchXmlOperator: 'next-x-months',
    example: 'Next 3 Months',
    requiresValue: true,
    minValue: 1,
    maxValue: 120
  },
  
  // Relative - Years
  [DateOperator.LastXYears]: {
    operator: DateOperator.LastXYears,
    category: DateOperatorCategory.Relative,
    displayName: 'Last X Years',
    description: 'Within the last X years',
    inputType: DateInputType.Number,
    fetchXmlOperator: 'last-x-years',
    example: 'Last 2 Years',
    requiresValue: true,
    minValue: 1,
    maxValue: 50
  },
  [DateOperator.NextXYears]: {
    operator: DateOperator.NextXYears,
    category: DateOperatorCategory.Relative,
    displayName: 'Next X Years',
    description: 'Within the next X years',
    inputType: DateInputType.Number,
    fetchXmlOperator: 'next-x-years',
    example: 'Next 2 Years',
    requiresValue: true,
    minValue: 1,
    maxValue: 50
  },
  
  // Period - Day
  [DateOperator.Today]: {
    operator: DateOperator.Today,
    category: DateOperatorCategory.Period,
    displayName: 'Today',
    description: 'Current day',
    inputType: DateInputType.None,
    fetchXmlOperator: 'today',
    example: 'Created On = Today',
    requiresValue: false
  },
  [DateOperator.Yesterday]: {
    operator: DateOperator.Yesterday,
    category: DateOperatorCategory.Period,
    displayName: 'Yesterday',
    description: 'Previous day',
    inputType: DateInputType.None,
    fetchXmlOperator: 'yesterday',
    example: 'Created On = Yesterday',
    requiresValue: false
  },
  [DateOperator.Tomorrow]: {
    operator: DateOperator.Tomorrow,
    category: DateOperatorCategory.Period,
    displayName: 'Tomorrow',
    description: 'Next day',
    inputType: DateInputType.None,
    fetchXmlOperator: 'tomorrow',
    example: 'Created On = Tomorrow',
    requiresValue: false
  },
  
  // Period - Week
  [DateOperator.ThisWeek]: {
    operator: DateOperator.ThisWeek,
    category: DateOperatorCategory.Period,
    displayName: 'This Week',
    description: 'Current week (Sunday-Saturday)',
    inputType: DateInputType.None,
    fetchXmlOperator: 'this-week',
    example: 'Created On = This Week',
    requiresValue: false
  },
  [DateOperator.LastWeek]: {
    operator: DateOperator.LastWeek,
    category: DateOperatorCategory.Period,
    displayName: 'Last Week',
    description: 'Previous week',
    inputType: DateInputType.None,
    fetchXmlOperator: 'last-week',
    example: 'Created On = Last Week',
    requiresValue: false
  },
  [DateOperator.NextWeek]: {
    operator: DateOperator.NextWeek,
    category: DateOperatorCategory.Period,
    displayName: 'Next Week',
    description: 'Following week',
    inputType: DateInputType.None,
    fetchXmlOperator: 'next-week',
    example: 'Created On = Next Week',
    requiresValue: false
  },
  
  // Period - Month
  [DateOperator.ThisMonth]: {
    operator: DateOperator.ThisMonth,
    category: DateOperatorCategory.Period,
    displayName: 'This Month',
    description: 'Current calendar month',
    inputType: DateInputType.None,
    fetchXmlOperator: 'this-month',
    example: 'Created On = This Month',
    requiresValue: false
  },
  [DateOperator.LastMonth]: {
    operator: DateOperator.LastMonth,
    category: DateOperatorCategory.Period,
    displayName: 'Last Month',
    description: 'Previous calendar month',
    inputType: DateInputType.None,
    fetchXmlOperator: 'last-month',
    example: 'Created On = Last Month',
    requiresValue: false
  },
  [DateOperator.NextMonth]: {
    operator: DateOperator.NextMonth,
    category: DateOperatorCategory.Period,
    displayName: 'Next Month',
    description: 'Following calendar month',
    inputType: DateInputType.None,
    fetchXmlOperator: 'next-month',
    example: 'Created On = Next Month',
    requiresValue: false
  },
  
  // Period - Year
  [DateOperator.ThisYear]: {
    operator: DateOperator.ThisYear,
    category: DateOperatorCategory.Period,
    displayName: 'This Year',
    description: 'Current calendar year',
    inputType: DateInputType.None,
    fetchXmlOperator: 'this-year',
    example: 'Created On = This Year',
    requiresValue: false
  },
  [DateOperator.LastYear]: {
    operator: DateOperator.LastYear,
    category: DateOperatorCategory.Period,
    displayName: 'Last Year',
    description: 'Previous calendar year',
    inputType: DateInputType.None,
    fetchXmlOperator: 'last-year',
    example: 'Created On = Last Year',
    requiresValue: false
  },
  [DateOperator.NextYear]: {
    operator: DateOperator.NextYear,
    category: DateOperatorCategory.Period,
    displayName: 'Next Year',
    description: 'Following calendar year',
    inputType: DateInputType.None,
    fetchXmlOperator: 'next-year',
    example: 'Created On = Next Year',
    requiresValue: false
  },
  
  // Fiscal - Year
  [DateOperator.ThisFiscalYear]: {
    operator: DateOperator.ThisFiscalYear,
    category: DateOperatorCategory.Fiscal,
    displayName: 'This Fiscal Year',
    description: 'Current fiscal year',
    inputType: DateInputType.None,
    fetchXmlOperator: 'this-fiscal-year',
    example: 'Created On = This Fiscal Year',
    requiresValue: false
  },
  [DateOperator.LastFiscalYear]: {
    operator: DateOperator.LastFiscalYear,
    category: DateOperatorCategory.Fiscal,
    displayName: 'Last Fiscal Year',
    description: 'Previous fiscal year',
    inputType: DateInputType.None,
    fetchXmlOperator: 'last-fiscal-year',
    example: 'Created On = Last Fiscal Year',
    requiresValue: false
  },
  [DateOperator.NextFiscalYear]: {
    operator: DateOperator.NextFiscalYear,
    category: DateOperatorCategory.Fiscal,
    displayName: 'Next Fiscal Year',
    description: 'Following fiscal year',
    inputType: DateInputType.None,
    fetchXmlOperator: 'next-fiscal-year',
    example: 'Created On = Next Fiscal Year',
    requiresValue: false
  },
  [DateOperator.InFiscalYear]: {
    operator: DateOperator.InFiscalYear,
    category: DateOperatorCategory.Fiscal,
    displayName: 'In Fiscal Year',
    description: 'Within a specific fiscal year',
    inputType: DateInputType.FiscalYear,
    fetchXmlOperator: 'in-fiscal-year',
    example: 'Created On in FY 2024',
    requiresValue: true
  },
  
  // Fiscal - Period
  [DateOperator.ThisFiscalPeriod]: {
    operator: DateOperator.ThisFiscalPeriod,
    category: DateOperatorCategory.Fiscal,
    displayName: 'This Fiscal Period',
    description: 'Current fiscal period',
    inputType: DateInputType.None,
    fetchXmlOperator: 'this-fiscal-period',
    example: 'Created On = This Fiscal Period',
    requiresValue: false
  },
  [DateOperator.LastFiscalPeriod]: {
    operator: DateOperator.LastFiscalPeriod,
    category: DateOperatorCategory.Fiscal,
    displayName: 'Last Fiscal Period',
    description: 'Previous fiscal period',
    inputType: DateInputType.None,
    fetchXmlOperator: 'last-fiscal-period',
    example: 'Created On = Last Fiscal Period',
    requiresValue: false
  },
  [DateOperator.NextFiscalPeriod]: {
    operator: DateOperator.NextFiscalPeriod,
    category: DateOperatorCategory.Fiscal,
    displayName: 'Next Fiscal Period',
    description: 'Following fiscal period',
    inputType: DateInputType.None,
    fetchXmlOperator: 'next-fiscal-period',
    example: 'Created On = Next Fiscal Period',
    requiresValue: false
  },
  [DateOperator.InFiscalPeriod]: {
    operator: DateOperator.InFiscalPeriod,
    category: DateOperatorCategory.Fiscal,
    displayName: 'In Fiscal Period',
    description: 'Within a specific fiscal period',
    inputType: DateInputType.FiscalPeriod,
    fetchXmlOperator: 'in-fiscal-period',
    example: 'Created On in FP Q1',
    requiresValue: true
  },
  [DateOperator.InOrBeforeFiscalPeriod]: {
    operator: DateOperator.InOrBeforeFiscalPeriod,
    category: DateOperatorCategory.Fiscal,
    displayName: 'In or Before Fiscal Period',
    description: 'In or before a specific fiscal period',
    inputType: DateInputType.FiscalPeriod,
    fetchXmlOperator: 'in-or-before-fiscal-period',
    example: 'Created On <= FP Q2',
    requiresValue: true
  },
  [DateOperator.InOrAfterFiscalPeriod]: {
    operator: DateOperator.InOrAfterFiscalPeriod,
    category: DateOperatorCategory.Fiscal,
    displayName: 'In or After Fiscal Period',
    description: 'In or after a specific fiscal period',
    inputType: DateInputType.FiscalPeriod,
    fetchXmlOperator: 'in-or-after-fiscal-period',
    example: 'Created On >= FP Q2',
    requiresValue: true
  },
  
  // Advanced
  [DateOperator.OlderThanXDays]: {
    operator: DateOperator.OlderThanXDays,
    category: DateOperatorCategory.Advanced,
    displayName: 'Older Than X Days',
    description: 'More than X days ago',
    inputType: DateInputType.Number,
    fetchXmlOperator: 'olderthan-x-days',
    example: 'Older Than 30 Days',
    requiresValue: true,
    minValue: 1,
    maxValue: 3650
  },
  [DateOperator.OlderThanXMonths]: {
    operator: DateOperator.OlderThanXMonths,
    category: DateOperatorCategory.Advanced,
    displayName: 'Older Than X Months',
    description: 'More than X months ago',
    inputType: DateInputType.Number,
    fetchXmlOperator: 'olderthan-x-months',
    example: 'Older Than 6 Months',
    requiresValue: true,
    minValue: 1,
    maxValue: 120
  },
  [DateOperator.OlderThanXYears]: {
    operator: DateOperator.OlderThanXYears,
    category: DateOperatorCategory.Advanced,
    displayName: 'Older Than X Years',
    description: 'More than X years ago',
    inputType: DateInputType.Number,
    fetchXmlOperator: 'olderthan-x-years',
    example: 'Older Than 2 Years',
    requiresValue: true,
    minValue: 1,
    maxValue: 50
  }
};

/**
 * Get operators by category
 */
export function getOperatorsByCategory(category: DateOperatorCategory): IDateOperatorMetadata[] {
  return Object.values(DATE_OPERATOR_METADATA).filter(
    meta => meta.category === category
  );
}

/**
 * Get operator metadata
 */
export function getOperatorMetadata(operator: DateOperator): IDateOperatorMetadata {
  return DATE_OPERATOR_METADATA[operator];
}

/**
 * Check if operator requires a value
 */
export function operatorRequiresValue(operator: DateOperator): boolean {
  return DATE_OPERATOR_METADATA[operator].requiresValue;
}

/**
 * Get input type for operator
 */
export function getOperatorInputType(operator: DateOperator): DateInputType {
  return DATE_OPERATOR_METADATA[operator].inputType;
}

// Made with Bob
