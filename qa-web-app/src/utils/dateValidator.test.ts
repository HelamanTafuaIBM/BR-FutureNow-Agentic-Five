/**
 * Tests for Date Validator Utilities
 */

import {
  validateDateValue,
  isDateInReasonableRange,
  isValidFiscalYear,
  isValidFiscalPeriod,
  isValidDateFormat,
  isValidISO8601,
  isDateInPast,
  isDateInFuture,
  isDateToday,
  validateDateRangeDuration,
  validateRelativeValue,
  validateDateCondition,
  hasDateValueChanged
} from './dateValidator';
import { DateOperator, IDateValue } from '../types/dateOperators';

describe('dateValidator', () => {
  describe('validateDateValue', () => {
    it('should validate single date operator', () => {
      const value: IDateValue = {
        operator: DateOperator.On,
        value: '2024-01-15'
      };
      const result = validateDateValue(DateOperator.On, value);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject missing date for single date operator', () => {
      const value: IDateValue = {
        operator: DateOperator.On
      };
      const result = validateDateValue(DateOperator.On, value);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Date is required');
    });

    it('should validate date range operator', () => {
      const value: IDateValue = {
        operator: DateOperator.Between,
        startDate: '2024-01-01',
        endDate: '2024-01-31'
      };
      const result = validateDateValue(DateOperator.Between, value);
      expect(result.isValid).toBe(true);
    });

    it('should reject invalid date range (start after end)', () => {
      const value: IDateValue = {
        operator: DateOperator.Between,
        startDate: '2024-01-31',
        endDate: '2024-01-01'
      };
      const result = validateDateValue(DateOperator.Between, value);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('before'))).toBe(true);
    });

    it('should validate number operator', () => {
      const value: IDateValue = {
        operator: DateOperator.LastXDays,
        value: 7
      };
      const result = validateDateValue(DateOperator.LastXDays, value);
      expect(result.isValid).toBe(true);
    });

    it('should reject negative number', () => {
      const value: IDateValue = {
        operator: DateOperator.LastXDays,
        value: -5
      };
      const result = validateDateValue(DateOperator.LastXDays, value);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('positive'))).toBe(true);
    });

    it('should reject number exceeding max', () => {
      const value: IDateValue = {
        operator: DateOperator.LastXDays,
        value: 10000
      };
      const result = validateDateValue(DateOperator.LastXDays, value);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('at most'))).toBe(true);
    });

    it('should validate fiscal year operator', () => {
      const value: IDateValue = {
        operator: DateOperator.InFiscalYear,
        fiscalYear: 2024
      };
      const result = validateDateValue(DateOperator.InFiscalYear, value);
      expect(result.isValid).toBe(true);
    });

    it('should validate fiscal period operator', () => {
      const value: IDateValue = {
        operator: DateOperator.InFiscalPeriod,
        fiscalYear: 2024,
        fiscalPeriod: 2
      };
      const result = validateDateValue(DateOperator.InFiscalPeriod, value);
      expect(result.isValid).toBe(true);
    });

    it('should not require value for period operators', () => {
      const value: IDateValue = {
        operator: DateOperator.Today
      };
      const result = validateDateValue(DateOperator.Today, value);
      expect(result.isValid).toBe(true);
    });
  });

  describe('isDateInReasonableRange', () => {
    it('should accept dates in reasonable range', () => {
      expect(isDateInReasonableRange(new Date('2024-01-15'))).toBe(true);
      expect(isDateInReasonableRange(new Date('1950-01-01'))).toBe(true);
      expect(isDateInReasonableRange(new Date('2099-12-31'))).toBe(true);
    });

    it('should reject dates outside reasonable range', () => {
      expect(isDateInReasonableRange(new Date('1899-12-31'))).toBe(false);
      expect(isDateInReasonableRange(new Date('2101-01-01'))).toBe(false);
    });
  });

  describe('isValidFiscalYear', () => {
    it('should validate fiscal years', () => {
      expect(isValidFiscalYear(2024)).toBe(true);
      expect(isValidFiscalYear(1900)).toBe(true);
      expect(isValidFiscalYear(2100)).toBe(true);
    });

    it('should reject invalid fiscal years', () => {
      expect(isValidFiscalYear(1899)).toBe(false);
      expect(isValidFiscalYear(2101)).toBe(false);
      expect(isValidFiscalYear(2024.5)).toBe(false);
    });
  });

  describe('isValidFiscalPeriod', () => {
    it('should validate fiscal periods', () => {
      expect(isValidFiscalPeriod(1)).toBe(true);
      expect(isValidFiscalPeriod(6)).toBe(true);
      expect(isValidFiscalPeriod(12)).toBe(true);
    });

    it('should reject invalid fiscal periods', () => {
      expect(isValidFiscalPeriod(0)).toBe(false);
      expect(isValidFiscalPeriod(13)).toBe(false);
      expect(isValidFiscalPeriod(1.5)).toBe(false);
    });
  });

  describe('isValidDateFormat', () => {
    it('should validate YYYY-MM-DD format', () => {
      expect(isValidDateFormat('2024-01-15')).toBe(true);
      expect(isValidDateFormat('2024-12-31')).toBe(true);
    });

    it('should reject invalid formats', () => {
      expect(isValidDateFormat('01/15/2024')).toBe(false);
      expect(isValidDateFormat('2024-1-15')).toBe(false);
      expect(isValidDateFormat('invalid')).toBe(false);
    });
  });

  describe('isValidISO8601', () => {
    it('should validate ISO 8601 format', () => {
      expect(isValidISO8601('2024-01-15T12:00:00Z')).toBe(true);
      expect(isValidISO8601('2024-01-15T12:00:00.000Z')).toBe(true);
    });

    it('should reject invalid ISO 8601', () => {
      expect(isValidISO8601('2024-01-15')).toBe(false);
      expect(isValidISO8601('invalid')).toBe(false);
    });
  });

  describe('isDateInPast', () => {
    it('should identify past dates', () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);
      expect(isDateInPast(pastDate)).toBe(true);
    });

    it('should identify future dates as not past', () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1);
      expect(isDateInPast(futureDate)).toBe(false);
    });
  });

  describe('isDateInFuture', () => {
    it('should identify future dates', () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1);
      expect(isDateInFuture(futureDate)).toBe(true);
    });

    it('should identify past dates as not future', () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);
      expect(isDateInFuture(pastDate)).toBe(false);
    });
  });

  describe('isDateToday', () => {
    it('should identify today', () => {
      expect(isDateToday(new Date())).toBe(true);
    });

    it('should identify yesterday as not today', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      expect(isDateToday(yesterday)).toBe(false);
    });
  });

  describe('validateDateRangeDuration', () => {
    it('should validate date range', () => {
      const start = new Date('2024-01-01');
      const end = new Date('2024-01-31');
      const result = validateDateRangeDuration(start, end);
      expect(result.isValid).toBe(true);
    });

    it('should reject invalid range (start after end)', () => {
      const start = new Date('2024-01-31');
      const end = new Date('2024-01-01');
      const result = validateDateRangeDuration(start, end);
      expect(result.isValid).toBe(false);
    });

    it('should enforce max duration', () => {
      const start = new Date('2024-01-01');
      const end = new Date('2024-12-31');
      const result = validateDateRangeDuration(start, end, 30);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('cannot exceed'))).toBe(true);
    });
  });

  describe('validateRelativeValue', () => {
    it('should validate positive integers', () => {
      expect(validateRelativeValue(7, 'days').isValid).toBe(true);
      expect(validateRelativeValue(1, 'hours').isValid).toBe(true);
    });

    it('should reject negative values', () => {
      const result = validateRelativeValue(-5, 'days');
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('positive'))).toBe(true);
    });

    it('should reject non-integers', () => {
      const result = validateRelativeValue(7.5, 'days');
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('whole number'))).toBe(true);
    });

    it('should enforce unit-specific limits', () => {
      expect(validateRelativeValue(10000, 'days').isValid).toBe(false);
      expect(validateRelativeValue(100, 'years').isValid).toBe(false);
    });
  });

  describe('validateDateCondition', () => {
    it('should validate complete date condition', () => {
      const value: IDateValue = {
        operator: DateOperator.LastXDays,
        value: 7
      };
      const result = validateDateCondition(DateOperator.LastXDays, value);
      expect(result.isValid).toBe(true);
    });

    it('should reject zero for "older than" operators', () => {
      const value: IDateValue = {
        operator: DateOperator.OlderThanXDays,
        value: 0
      };
      const result = validateDateCondition(DateOperator.OlderThanXDays, value);
      expect(result.isValid).toBe(false);
    });
  });

  describe('hasDateValueChanged', () => {
    it('should detect operator change', () => {
      const oldValue: IDateValue = { operator: DateOperator.Today };
      const newValue: IDateValue = { operator: DateOperator.Yesterday };
      expect(hasDateValueChanged(oldValue, newValue)).toBe(true);
    });

    it('should detect value change', () => {
      const oldValue: IDateValue = { operator: DateOperator.LastXDays, value: 7 };
      const newValue: IDateValue = { operator: DateOperator.LastXDays, value: 30 };
      expect(hasDateValueChanged(oldValue, newValue)).toBe(true);
    });

    it('should detect date range change', () => {
      const oldValue: IDateValue = {
        operator: DateOperator.Between,
        startDate: '2024-01-01',
        endDate: '2024-01-31'
      };
      const newValue: IDateValue = {
        operator: DateOperator.Between,
        startDate: '2024-01-01',
        endDate: '2024-02-29'
      };
      expect(hasDateValueChanged(oldValue, newValue)).toBe(true);
    });

    it('should detect no change', () => {
      const oldValue: IDateValue = { operator: DateOperator.Today };
      const newValue: IDateValue = { operator: DateOperator.Today };
      expect(hasDateValueChanged(oldValue, newValue)).toBe(false);
    });
  });
});

// Made with Bob
