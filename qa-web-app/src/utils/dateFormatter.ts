/**
 * Date Formatting Utilities
 * Handles date formatting for display and FetchXML
 */

import { DateOperator } from '../types/dateOperators';

/**
 * Format date for display in UI (localized)
 */
export function formatDateForDisplay(date: Date | string): string {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    if (isNaN(dateObj.getTime())) {
      return 'Invalid Date';
    }

    return dateObj.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch (error) {
    return 'Invalid Date';
  }
}

/**
 * Format date for FetchXML (ISO 8601 format in UTC)
 */
export function formatDateForFetchXml(date: Date | string): string {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    if (isNaN(dateObj.getTime())) {
      throw new Error('Invalid date');
    }

    // FetchXML expects ISO 8601 format: YYYY-MM-DDTHH:mm:ssZ
    return dateObj.toISOString();
  } catch (error) {
    throw new Error(`Failed to format date for FetchXML: ${error}`);
  }
}

/**
 * Format date for FetchXML (date only, no time)
 */
export function formatDateOnlyForFetchXml(date: Date | string): string {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    if (isNaN(dateObj.getTime())) {
      throw new Error('Invalid date');
    }

    // Format as YYYY-MM-DD
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
  } catch (error) {
    throw new Error(`Failed to format date: ${error}`);
  }
}

/**
 * Parse date from FetchXML format
 */
export function parseDateFromFetchXml(dateString: string): Date {
  try {
    const date = new Date(dateString);
    
    if (isNaN(date.getTime())) {
      throw new Error('Invalid date string');
    }
    
    return date;
  } catch (error) {
    throw new Error(`Failed to parse date from FetchXML: ${error}`);
  }
}

/**
 * Get relative date description for display
 */
export function getRelativeDateDescription(
  operator: DateOperator,
  value?: number
): string {
  switch (operator) {
    // Relative with value
    case DateOperator.LastXHours:
      return `Last ${value || 'X'} Hour${value !== 1 ? 's' : ''}`;
    case DateOperator.NextXHours:
      return `Next ${value || 'X'} Hour${value !== 1 ? 's' : ''}`;
    case DateOperator.LastXDays:
      return `Last ${value || 'X'} Day${value !== 1 ? 's' : ''}`;
    case DateOperator.NextXDays:
      return `Next ${value || 'X'} Day${value !== 1 ? 's' : ''}`;
    case DateOperator.LastXWeeks:
      return `Last ${value || 'X'} Week${value !== 1 ? 's' : ''}`;
    case DateOperator.NextXWeeks:
      return `Next ${value || 'X'} Week${value !== 1 ? 's' : ''}`;
    case DateOperator.LastXMonths:
      return `Last ${value || 'X'} Month${value !== 1 ? 's' : ''}`;
    case DateOperator.NextXMonths:
      return `Next ${value || 'X'} Month${value !== 1 ? 's' : ''}`;
    case DateOperator.LastXYears:
      return `Last ${value || 'X'} Year${value !== 1 ? 's' : ''}`;
    case DateOperator.NextXYears:
      return `Next ${value || 'X'} Year${value !== 1 ? 's' : ''}`;
    case DateOperator.OlderThanXDays:
      return `Older Than ${value || 'X'} Day${value !== 1 ? 's' : ''}`;
    case DateOperator.OlderThanXMonths:
      return `Older Than ${value || 'X'} Month${value !== 1 ? 's' : ''}`;
    case DateOperator.OlderThanXYears:
      return `Older Than ${value || 'X'} Year${value !== 1 ? 's' : ''}`;
    
    // Period operators
    case DateOperator.Today:
      return 'Today';
    case DateOperator.Yesterday:
      return 'Yesterday';
    case DateOperator.Tomorrow:
      return 'Tomorrow';
    case DateOperator.ThisWeek:
      return 'This Week';
    case DateOperator.LastWeek:
      return 'Last Week';
    case DateOperator.NextWeek:
      return 'Next Week';
    case DateOperator.ThisMonth:
      return 'This Month';
    case DateOperator.LastMonth:
      return 'Last Month';
    case DateOperator.NextMonth:
      return 'Next Month';
    case DateOperator.ThisYear:
      return 'This Year';
    case DateOperator.LastYear:
      return 'Last Year';
    case DateOperator.NextYear:
      return 'Next Year';
    
    // Fiscal operators
    case DateOperator.ThisFiscalYear:
      return 'This Fiscal Year';
    case DateOperator.LastFiscalYear:
      return 'Last Fiscal Year';
    case DateOperator.NextFiscalYear:
      return 'Next Fiscal Year';
    case DateOperator.ThisFiscalPeriod:
      return 'This Fiscal Period';
    case DateOperator.LastFiscalPeriod:
      return 'Last Fiscal Period';
    case DateOperator.NextFiscalPeriod:
      return 'Next Fiscal Period';
    
    default:
      return operator;
  }
}

/**
 * Convert user's local date to UTC
 */
export function convertToUTC(date: Date): Date {
  return new Date(Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds()
  ));
}

/**
 * Convert UTC date to user's local timezone
 */
export function convertFromUTC(date: Date): Date {
  const utcTime = date.getTime();
  const offset = date.getTimezoneOffset() * 60000; // offset in milliseconds
  return new Date(utcTime - offset);
}

/**
 * Get timezone offset string (e.g., "UTC-5" or "UTC+2")
 */
export function getTimezoneOffsetString(): string {
  const offset = new Date().getTimezoneOffset();
  const hours = Math.abs(Math.floor(offset / 60));
  const minutes = Math.abs(offset % 60);
  const sign = offset <= 0 ? '+' : '-';
  
  if (minutes === 0) {
    return `UTC${sign}${hours}`;
  }
  return `UTC${sign}${hours}:${String(minutes).padStart(2, '0')}`;
}

/**
 * Get timezone name (e.g., "America/Chicago")
 */
export function getTimezoneName(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'Unknown';
  }
}

/**
 * Format date with time for display
 */
export function formatDateTimeForDisplay(date: Date | string): string {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    if (isNaN(dateObj.getTime())) {
      return 'Invalid Date';
    }

    return dateObj.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  } catch (error) {
    return 'Invalid Date';
  }
}

/**
 * Calculate date range for relative operators
 */
export function calculateRelativeDateRange(
  operator: DateOperator,
  value: number
): { startDate: Date; endDate: Date } {
  const now = new Date();
  let startDate: Date;
  let endDate: Date;

  switch (operator) {
    case DateOperator.LastXHours:
      startDate = new Date(now.getTime() - value * 60 * 60 * 1000);
      endDate = now;
      break;
    
    case DateOperator.NextXHours:
      startDate = now;
      endDate = new Date(now.getTime() + value * 60 * 60 * 1000);
      break;
    
    case DateOperator.LastXDays:
      startDate = new Date(now);
      startDate.setDate(now.getDate() - value);
      endDate = now;
      break;
    
    case DateOperator.NextXDays:
      startDate = now;
      endDate = new Date(now);
      endDate.setDate(now.getDate() + value);
      break;
    
    case DateOperator.LastXWeeks:
      startDate = new Date(now);
      startDate.setDate(now.getDate() - value * 7);
      endDate = now;
      break;
    
    case DateOperator.NextXWeeks:
      startDate = now;
      endDate = new Date(now);
      endDate.setDate(now.getDate() + value * 7);
      break;
    
    case DateOperator.LastXMonths:
      startDate = new Date(now);
      startDate.setMonth(now.getMonth() - value);
      endDate = now;
      break;
    
    case DateOperator.NextXMonths:
      startDate = now;
      endDate = new Date(now);
      endDate.setMonth(now.getMonth() + value);
      break;
    
    case DateOperator.LastXYears:
      startDate = new Date(now);
      startDate.setFullYear(now.getFullYear() - value);
      endDate = now;
      break;
    
    case DateOperator.NextXYears:
      startDate = now;
      endDate = new Date(now);
      endDate.setFullYear(now.getFullYear() + value);
      break;
    
    case DateOperator.OlderThanXDays:
      endDate = new Date(now);
      endDate.setDate(now.getDate() - value);
      startDate = new Date(0); // Beginning of time
      break;
    
    case DateOperator.OlderThanXMonths:
      endDate = new Date(now);
      endDate.setMonth(now.getMonth() - value);
      startDate = new Date(0);
      break;
    
    case DateOperator.OlderThanXYears:
      endDate = new Date(now);
      endDate.setFullYear(now.getFullYear() - value);
      startDate = new Date(0);
      break;
    
    default:
      startDate = now;
      endDate = now;
  }

  return { startDate, endDate };
}

/**
 * Get start and end of day
 */
export function getStartOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

export function getEndOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

/**
 * Get start and end of week (Sunday to Saturday)
 */
export function getStartOfWeek(date: Date): Date {
  const result = new Date(date);
  const day = result.getDay();
  result.setDate(result.getDate() - day);
  return getStartOfDay(result);
}

export function getEndOfWeek(date: Date): Date {
  const result = new Date(date);
  const day = result.getDay();
  result.setDate(result.getDate() + (6 - day));
  return getEndOfDay(result);
}

/**
 * Get start and end of month
 */
export function getStartOfMonth(date: Date): Date {
  const result = new Date(date);
  result.setDate(1);
  return getStartOfDay(result);
}

export function getEndOfMonth(date: Date): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + 1, 0);
  return getEndOfDay(result);
}

/**
 * Get start and end of year
 */
export function getStartOfYear(date: Date): Date {
  const result = new Date(date);
  result.setMonth(0, 1);
  return getStartOfDay(result);
}

export function getEndOfYear(date: Date): Date {
  const result = new Date(date);
  result.setMonth(11, 31);
  return getEndOfDay(result);
}

/**
 * Check if date is valid
 */
export function isValidDate(date: any): boolean {
  if (date instanceof Date) {
    return !isNaN(date.getTime());
  }
  if (typeof date === 'string') {
    const parsed = new Date(date);
    return !isNaN(parsed.getTime());
  }
  return false;
}

/**
 * Format date range for display
 */
export function formatDateRangeForDisplay(startDate: Date | string, endDate: Date | string): string {
  const start = formatDateForDisplay(startDate);
  const end = formatDateForDisplay(endDate);
  return `${start} - ${end}`;
}

// Made with Bob
