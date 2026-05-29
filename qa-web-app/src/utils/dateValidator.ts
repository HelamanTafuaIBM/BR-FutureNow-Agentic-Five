/**
 * Date Validation Utilities
 * Validates date inputs for various operators
 */

import {
  DateOperator,
  IDateValue,
  getOperatorMetadata,
  DateInputType
} from '../types/dateOperators';
import { isValidDate } from './dateFormatter';

/**
 * Validation result interface
 */
export interface IDateValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Validate date value based on operator
 */
export function validateDateValue(
  operator: DateOperator,
  value: IDateValue
): IDateValidationResult {
  const errors: string[] = [];
  const metadata = getOperatorMetadata(operator);

  // Check if value is required
  if (metadata.requiresValue) {
    switch (metadata.inputType) {
      case DateInputType.SingleDate:
        if (!value.value) {
          errors.push('Date is required');
        } else if (!isValidDate(value.value)) {
          errors.push('Invalid date format');
        } else {
          // Check if date is within reasonable range
          const date = new Date(value.value);
          if (!isDateInReasonableRange(date)) {
            errors.push('Date is outside reasonable range (1900-2100)');
          }
        }
        break;

      case DateInputType.DateRange:
        if (!value.startDate) {
          errors.push('Start date is required');
        } else if (!isValidDate(value.startDate)) {
          errors.push('Invalid start date format');
        }

        if (!value.endDate) {
          errors.push('End date is required');
        } else if (!isValidDate(value.endDate)) {
          errors.push('Invalid end date format');
        }

        // Check if start date is before end date
        if (value.startDate && value.endDate && 
            isValidDate(value.startDate) && isValidDate(value.endDate)) {
          const start = new Date(value.startDate);
          const end = new Date(value.endDate);
          
          if (start > end) {
            errors.push('Start date must be before or equal to end date');
          }

          if (!isDateInReasonableRange(start)) {
            errors.push('Start date is outside reasonable range (1900-2100)');
          }

          if (!isDateInReasonableRange(end)) {
            errors.push('End date is outside reasonable range (1900-2100)');
          }
        }
        break;

      case DateInputType.Number:
        if (value.value === undefined || value.value === null) {
          errors.push('Value is required');
        } else {
          const numValue = typeof value.value === 'number' 
            ? value.value 
            : parseInt(String(value.value), 10);

          if (isNaN(numValue)) {
            errors.push('Value must be a number');
          } else {
            // Check min/max constraints
            if (metadata.minValue !== undefined && numValue < metadata.minValue) {
              errors.push(`Value must be at least ${metadata.minValue}`);
            }
            if (metadata.maxValue !== undefined && numValue > metadata.maxValue) {
              errors.push(`Value must be at most ${metadata.maxValue}`);
            }
            if (numValue <= 0) {
              errors.push('Value must be positive');
            }
            if (!Number.isInteger(numValue)) {
              errors.push('Value must be a whole number');
            }
          }
        }
        break;

      case DateInputType.FiscalYear:
        if (!value.fiscalYear) {
          errors.push('Fiscal year is required');
        } else {
          if (!isValidFiscalYear(value.fiscalYear)) {
            errors.push('Invalid fiscal year (must be between 1900 and 2100)');
          }
        }
        break;

      case DateInputType.FiscalPeriod:
        if (!value.fiscalYear) {
          errors.push('Fiscal year is required');
        } else if (!isValidFiscalYear(value.fiscalYear)) {
          errors.push('Invalid fiscal year (must be between 1900 and 2100)');
        }

        if (!value.fiscalPeriod) {
          errors.push('Fiscal period is required');
        } else if (!isValidFiscalPeriod(value.fiscalPeriod)) {
          errors.push('Invalid fiscal period (must be between 1 and 12)');
        }
        break;
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Check if date is within reasonable range (1900-2100)
 */
export function isDateInReasonableRange(date: Date): boolean {
  const year = date.getFullYear();
  return year >= 1900 && year <= 2100;
}

/**
 * Validate fiscal year
 */
export function isValidFiscalYear(year: number): boolean {
  return Number.isInteger(year) && year >= 1900 && year <= 2100;
}

/**
 * Validate fiscal period
 */
export function isValidFiscalPeriod(period: number): boolean {
  return Number.isInteger(period) && period >= 1 && period <= 12;
}

/**
 * Validate date format (YYYY-MM-DD)
 */
export function isValidDateFormat(dateString: string): boolean {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateString)) {
    return false;
  }

  const date = new Date(dateString);
  return isValidDate(date);
}

/**
 * Validate ISO 8601 date format
 */
export function isValidISO8601(dateString: string): boolean {
  const iso8601Regex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
  if (!iso8601Regex.test(dateString)) {
    return false;
  }

  const date = new Date(dateString);
  return isValidDate(date);
}

/**
 * Check if date is in the past
 */
export function isDateInPast(date: Date | string): boolean {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj < new Date();
}

/**
 * Check if date is in the future
 */
export function isDateInFuture(date: Date | string): boolean {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj > new Date();
}

/**
 * Check if date is today
 */
export function isDateToday(date: Date | string): boolean {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const today = new Date();
  
  return dateObj.getFullYear() === today.getFullYear() &&
         dateObj.getMonth() === today.getMonth() &&
         dateObj.getDate() === today.getDate();
}

/**
 * Validate date range duration
 */
export function validateDateRangeDuration(
  startDate: Date | string,
  endDate: Date | string,
  maxDays?: number
): IDateValidationResult {
  const errors: string[] = [];
  
  const start = typeof startDate === 'string' ? new Date(startDate) : startDate;
  const end = typeof endDate === 'string' ? new Date(endDate) : endDate;

  if (!isValidDate(start)) {
    errors.push('Invalid start date');
  }

  if (!isValidDate(end)) {
    errors.push('Invalid end date');
  }

  if (errors.length === 0) {
    if (start > end) {
      errors.push('Start date must be before or equal to end date');
    }

    if (maxDays) {
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays > maxDays) {
        errors.push(`Date range cannot exceed ${maxDays} days`);
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate relative date value
 */
export function validateRelativeValue(
  value: number,
  unit: 'hours' | 'days' | 'weeks' | 'months' | 'years'
): IDateValidationResult {
  const errors: string[] = [];

  if (!Number.isInteger(value)) {
    errors.push('Value must be a whole number');
  }

  if (value <= 0) {
    errors.push('Value must be positive');
  }

  // Set reasonable limits based on unit
  const limits: Record<string, number> = {
    hours: 8760,   // 365 days
    days: 3650,    // ~10 years
    weeks: 520,    // ~10 years
    months: 120,   // 10 years
    years: 50
  };

  if (value > limits[unit]) {
    errors.push(`Value cannot exceed ${limits[unit]} ${unit}`);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Sanitize date input
 */
export function sanitizeDateInput(input: string): string {
  // Remove any non-date characters
  return input.replace(/[^0-9-T:Z.]/g, '');
}

/**
 * Check if two dates are the same day
 */
export function isSameDay(date1: Date | string, date2: Date | string): boolean {
  const d1 = typeof date1 === 'string' ? new Date(date1) : date1;
  const d2 = typeof date2 === 'string' ? new Date(date2) : date2;

  return d1.getFullYear() === d2.getFullYear() &&
         d1.getMonth() === d2.getMonth() &&
         d1.getDate() === d2.getDate();
}

/**
 * Get validation error message for display
 */
export function getValidationErrorMessage(result: IDateValidationResult): string {
  if (result.isValid) {
    return '';
  }

  if (result.errors.length === 1) {
    return result.errors[0];
  }

  return `Multiple errors:\n${result.errors.map((e, i) => `${i + 1}. ${e}`).join('\n')}`;
}

/**
 * Validate complete date condition
 */
export function validateDateCondition(
  operator: DateOperator,
  value: IDateValue
): IDateValidationResult {
  // First validate the value itself
  const valueValidation = validateDateValue(operator, value);
  
  if (!valueValidation.isValid) {
    return valueValidation;
  }

  // Additional business logic validations
  const errors: string[] = [];

  // For "older than" operators, ensure the value makes sense
  if (operator === DateOperator.OlderThanXDays ||
      operator === DateOperator.OlderThanXMonths ||
      operator === DateOperator.OlderThanXYears) {
    const numValue = value.value as number;
    if (numValue === 0) {
      errors.push('Value must be greater than 0 for "older than" operators');
    }
  }

  return {
    isValid: errors.length === 0,
    errors: [...valueValidation.errors, ...errors]
  };
}

/**
 * Check if date value has changed
 */
export function hasDateValueChanged(
  oldValue: IDateValue,
  newValue: IDateValue
): boolean {
  if (oldValue.operator !== newValue.operator) {
    return true;
  }

  if (oldValue.value !== newValue.value) {
    return true;
  }

  if (oldValue.startDate !== newValue.startDate) {
    return true;
  }

  if (oldValue.endDate !== newValue.endDate) {
    return true;
  }

  if (oldValue.fiscalYear !== newValue.fiscalYear) {
    return true;
  }

  if (oldValue.fiscalPeriod !== newValue.fiscalPeriod) {
    return true;
  }

  return false;
}

// Made with Bob
