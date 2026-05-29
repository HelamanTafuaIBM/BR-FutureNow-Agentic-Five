/**
 * Tests for Date Formatter Utilities
 */

import {
  formatDateForDisplay,
  formatDateForFetchXml,
  formatDateOnlyForFetchXml,
  parseDateFromFetchXml,
  getRelativeDateDescription,
  convertToUTC,
  convertFromUTC,
  getTimezoneOffsetString,
  calculateRelativeDateRange,
  getStartOfDay,
  getEndOfDay,
  getStartOfWeek,
  getEndOfWeek,
  getStartOfMonth,
  getEndOfMonth,
  getStartOfYear,
  getEndOfYear,
  isValidDate,
  formatDateRangeForDisplay
} from './dateFormatter';
import { DateOperator } from '../types/dateOperators';

describe('dateFormatter', () => {
  describe('formatDateForDisplay', () => {
    it('should format date for display', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      const result = formatDateForDisplay(date);
      expect(result).toContain('Jan');
      expect(result).toContain('15');
      expect(result).toContain('2024');
    });

    it('should handle string dates', () => {
      const result = formatDateForDisplay('2024-01-15');
      expect(result).toContain('Jan');
      expect(result).toContain('15');
      expect(result).toContain('2024');
    });

    it('should return "Invalid Date" for invalid input', () => {
      expect(formatDateForDisplay('invalid')).toBe('Invalid Date');
    });
  });

  describe('formatDateForFetchXml', () => {
    it('should format date as ISO 8601', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      const result = formatDateForFetchXml(date);
      expect(result).toBe('2024-01-15T12:00:00.000Z');
    });

    it('should handle string dates', () => {
      const result = formatDateForFetchXml('2024-01-15T12:00:00Z');
      expect(result).toContain('2024-01-15');
    });

    it('should throw for invalid dates', () => {
      expect(() => formatDateForFetchXml('invalid')).toThrow();
    });
  });

  describe('formatDateOnlyForFetchXml', () => {
    it('should format date without time', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      const result = formatDateOnlyForFetchXml(date);
      expect(result).toBe('2024-01-15');
    });
  });

  describe('parseDateFromFetchXml', () => {
    it('should parse ISO 8601 date string', () => {
      const result = parseDateFromFetchXml('2024-01-15T12:00:00Z');
      expect(result).toBeInstanceOf(Date);
      expect(result.getFullYear()).toBe(2024);
    });

    it('should throw for invalid date string', () => {
      expect(() => parseDateFromFetchXml('invalid')).toThrow();
    });
  });

  describe('getRelativeDateDescription', () => {
    it('should describe LastXDays', () => {
      expect(getRelativeDateDescription(DateOperator.LastXDays, 7)).toBe('Last 7 Days');
      expect(getRelativeDateDescription(DateOperator.LastXDays, 1)).toBe('Last 1 Day');
    });

    it('should describe period operators', () => {
      expect(getRelativeDateDescription(DateOperator.Today)).toBe('Today');
      expect(getRelativeDateDescription(DateOperator.ThisMonth)).toBe('This Month');
      expect(getRelativeDateDescription(DateOperator.ThisYear)).toBe('This Year');
    });

    it('should describe fiscal operators', () => {
      expect(getRelativeDateDescription(DateOperator.ThisFiscalYear)).toBe('This Fiscal Year');
      expect(getRelativeDateDescription(DateOperator.LastFiscalPeriod)).toBe('Last Fiscal Period');
    });
  });

  describe('convertToUTC', () => {
    it('should convert local date to UTC', () => {
      const local = new Date(2024, 0, 15, 12, 0, 0);
      const utc = convertToUTC(local);
      expect(utc.getUTCFullYear()).toBe(2024);
      expect(utc.getUTCMonth()).toBe(0);
      expect(utc.getUTCDate()).toBe(15);
    });
  });

  describe('getTimezoneOffsetString', () => {
    it('should return timezone offset string', () => {
      const result = getTimezoneOffsetString();
      expect(result).toMatch(/^UTC[+-]\d+(:?\d{2})?$/);
    });
  });

  describe('calculateRelativeDateRange', () => {
    it('should calculate LastXDays range', () => {
      const { startDate, endDate } = calculateRelativeDateRange(DateOperator.LastXDays, 7);
      const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      expect(diffDays).toBe(7);
    });

    it('should calculate NextXMonths range', () => {
      const { startDate, endDate } = calculateRelativeDateRange(DateOperator.NextXMonths, 3);
      expect(endDate.getTime()).toBeGreaterThan(startDate.getTime());
    });

    it('should calculate OlderThanXDays range', () => {
      const { startDate, endDate } = calculateRelativeDateRange(DateOperator.OlderThanXDays, 30);
      expect(startDate.getTime()).toBeLessThan(endDate.getTime());
    });
  });

  describe('date boundary functions', () => {
    const testDate = new Date('2024-01-15T12:30:45.123Z');

    it('should get start of day', () => {
      const result = getStartOfDay(testDate);
      expect(result.getHours()).toBe(0);
      expect(result.getMinutes()).toBe(0);
      expect(result.getSeconds()).toBe(0);
      expect(result.getMilliseconds()).toBe(0);
    });

    it('should get end of day', () => {
      const result = getEndOfDay(testDate);
      expect(result.getHours()).toBe(23);
      expect(result.getMinutes()).toBe(59);
      expect(result.getSeconds()).toBe(59);
      expect(result.getMilliseconds()).toBe(999);
    });

    it('should get start of week', () => {
      const result = getStartOfWeek(testDate);
      expect(result.getDay()).toBe(0); // Sunday
    });

    it('should get end of week', () => {
      const result = getEndOfWeek(testDate);
      expect(result.getDay()).toBe(6); // Saturday
    });

    it('should get start of month', () => {
      const result = getStartOfMonth(testDate);
      expect(result.getDate()).toBe(1);
    });

    it('should get end of month', () => {
      const result = getEndOfMonth(testDate);
      expect(result.getDate()).toBe(31); // January has 31 days
    });

    it('should get start of year', () => {
      const result = getStartOfYear(testDate);
      expect(result.getMonth()).toBe(0);
      expect(result.getDate()).toBe(1);
    });

    it('should get end of year', () => {
      const result = getEndOfYear(testDate);
      expect(result.getMonth()).toBe(11);
      expect(result.getDate()).toBe(31);
    });
  });

  describe('isValidDate', () => {
    it('should validate Date objects', () => {
      expect(isValidDate(new Date())).toBe(true);
      expect(isValidDate(new Date('invalid'))).toBe(false);
    });

    it('should validate date strings', () => {
      expect(isValidDate('2024-01-15')).toBe(true);
      expect(isValidDate('invalid')).toBe(false);
    });

    it('should reject non-date values', () => {
      expect(isValidDate(null)).toBe(false);
      expect(isValidDate(undefined)).toBe(false);
      expect(isValidDate(123)).toBe(false);
    });
  });

  describe('formatDateRangeForDisplay', () => {
    it('should format date range', () => {
      const start = new Date('2024-01-01');
      const end = new Date('2024-01-31');
      const result = formatDateRangeForDisplay(start, end);
      expect(result).toContain('Jan 1, 2024');
      expect(result).toContain('Jan 31, 2024');
      expect(result).toContain('-');
    });
  });
});

// Made with Bob
