/**
 * Fiscal Calendar Service
 * Handles fiscal year and period calculations
 */

import { IFiscalCalendarSettings, IFiscalPeriod } from '../types/dateOperators';

/**
 * Default fiscal calendar settings (matches standard calendar year)
 */
const DEFAULT_FISCAL_SETTINGS: IFiscalCalendarSettings = {
  fiscalYearStartMonth: 1,  // January
  fiscalYearStartDay: 1,
  fiscalPeriodType: 'quarterly',
  periodsPerYear: 4
};

/**
 * Fiscal Calendar Service Class
 */
class FiscalCalendarService {
  private settings: IFiscalCalendarSettings;
  private cache: Map<string, any>;

  constructor() {
    this.settings = DEFAULT_FISCAL_SETTINGS;
    this.cache = new Map();
  }

  /**
   * Load fiscal calendar settings from organization
   */
  async loadFiscalSettings(): Promise<IFiscalCalendarSettings> {
    const cacheKey = 'fiscal-settings';
    
    // Check cache first
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    try {
      // In a real implementation, this would fetch from Dataverse
      // For now, return default settings
      console.log('[FiscalCalendar] Loading fiscal calendar settings...');
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 100));
      
      this.settings = DEFAULT_FISCAL_SETTINGS;
      this.cache.set(cacheKey, this.settings);
      
      console.log('[FiscalCalendar] Settings loaded:', this.settings);
      return this.settings;
    } catch (error) {
      console.error('[FiscalCalendar] Failed to load settings:', error);
      return DEFAULT_FISCAL_SETTINGS;
    }
  }

  /**
   * Update fiscal calendar settings
   */
  updateSettings(settings: Partial<IFiscalCalendarSettings>): void {
    this.settings = {
      ...this.settings,
      ...settings
    };
    this.cache.clear();
    console.log('[FiscalCalendar] Settings updated:', this.settings);
  }

  /**
   * Get current fiscal calendar settings
   */
  getSettings(): IFiscalCalendarSettings {
    return { ...this.settings };
  }

  /**
   * Calculate fiscal year for a given date
   */
  getFiscalYear(date: Date = new Date()): number {
    const year = date.getFullYear();
    const month = date.getMonth() + 1; // 0-based to 1-based
    const day = date.getDate();

    // If we're before the fiscal year start, we're in the previous fiscal year
    if (month < this.settings.fiscalYearStartMonth ||
        (month === this.settings.fiscalYearStartMonth && 
         day < this.settings.fiscalYearStartDay)) {
      return year;
    }

    return year + 1;
  }

  /**
   * Get fiscal year start date
   */
  getFiscalYearStart(fiscalYear: number): Date {
    // Fiscal year starts in the previous calendar year
    const calendarYear = fiscalYear - 1;
    return new Date(
      calendarYear,
      this.settings.fiscalYearStartMonth - 1,
      this.settings.fiscalYearStartDay,
      0, 0, 0, 0
    );
  }

  /**
   * Get fiscal year end date
   */
  getFiscalYearEnd(fiscalYear: number): Date {
    const startDate = this.getFiscalYearStart(fiscalYear);
    const endDate = new Date(startDate);
    endDate.setFullYear(endDate.getFullYear() + 1);
    endDate.setDate(endDate.getDate() - 1);
    endDate.setHours(23, 59, 59, 999);
    return endDate;
  }

  /**
   * Get fiscal year date range
   */
  getFiscalYearRange(fiscalYear: number): { start: Date; end: Date } {
    return {
      start: this.getFiscalYearStart(fiscalYear),
      end: this.getFiscalYearEnd(fiscalYear)
    };
  }

  /**
   * Calculate fiscal period for a given date
   */
  getFiscalPeriod(date: Date = new Date()): number {
    const fiscalYear = this.getFiscalYear(date);
    const fiscalYearStart = this.getFiscalYearStart(fiscalYear);
    
    // Calculate months since fiscal year start
    const monthsSinceStart = this.getMonthsDifference(fiscalYearStart, date);
    
    // Calculate period based on period type
    switch (this.settings.fiscalPeriodType) {
      case 'monthly':
        return Math.min(monthsSinceStart + 1, 12);
      
      case 'quarterly':
        return Math.min(Math.floor(monthsSinceStart / 3) + 1, 4);
      
      case 'custom':
        return this.getCustomFiscalPeriod(date);
      
      default:
        return Math.min(Math.floor(monthsSinceStart / 3) + 1, 4);
    }
  }

  /**
   * Get fiscal period start date
   */
  getFiscalPeriodStart(fiscalYear: number, period: number): Date {
    const fiscalYearStart = this.getFiscalYearStart(fiscalYear);
    
    switch (this.settings.fiscalPeriodType) {
      case 'monthly':
        const monthlyStart = new Date(fiscalYearStart);
        monthlyStart.setMonth(monthlyStart.getMonth() + (period - 1));
        return monthlyStart;
      
      case 'quarterly':
        const quarterlyStart = new Date(fiscalYearStart);
        quarterlyStart.setMonth(quarterlyStart.getMonth() + ((period - 1) * 3));
        return quarterlyStart;
      
      case 'custom':
        return this.getCustomFiscalPeriodStart(fiscalYear, period);
      
      default:
        const defaultStart = new Date(fiscalYearStart);
        defaultStart.setMonth(defaultStart.getMonth() + ((period - 1) * 3));
        return defaultStart;
    }
  }

  /**
   * Get fiscal period end date
   */
  getFiscalPeriodEnd(fiscalYear: number, period: number): Date {
    const periodStart = this.getFiscalPeriodStart(fiscalYear, period);
    const periodEnd = new Date(periodStart);
    
    switch (this.settings.fiscalPeriodType) {
      case 'monthly':
        periodEnd.setMonth(periodEnd.getMonth() + 1);
        break;
      
      case 'quarterly':
        periodEnd.setMonth(periodEnd.getMonth() + 3);
        break;
      
      case 'custom':
        return this.getCustomFiscalPeriodEnd(fiscalYear, period);
      
      default:
        periodEnd.setMonth(periodEnd.getMonth() + 3);
    }
    
    periodEnd.setDate(periodEnd.getDate() - 1);
    periodEnd.setHours(23, 59, 59, 999);
    return periodEnd;
  }

  /**
   * Get fiscal period date range
   */
  getFiscalPeriodRange(fiscalYear: number, period: number): { start: Date; end: Date } {
    return {
      start: this.getFiscalPeriodStart(fiscalYear, period),
      end: this.getFiscalPeriodEnd(fiscalYear, period)
    };
  }

  /**
   * Get current fiscal year
   */
  getCurrentFiscalYear(): number {
    return this.getFiscalYear(new Date());
  }

  /**
   * Get current fiscal period
   */
  getCurrentFiscalPeriod(): number {
    return this.getFiscalPeriod(new Date());
  }

  /**
   * Get fiscal period name
   */
  getFiscalPeriodName(period: number): string {
    switch (this.settings.fiscalPeriodType) {
      case 'monthly':
        const monthNames = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December'
        ];
        return monthNames[period - 1] || `Period ${period}`;
      
      case 'quarterly':
        return `Q${period}`;
      
      case 'custom':
        if (this.settings.customPeriods && this.settings.customPeriods[period - 1]) {
          return this.settings.customPeriods[period - 1].name;
        }
        return `Period ${period}`;
      
      default:
        return `Q${period}`;
    }
  }

  /**
   * Check if date is in fiscal year
   */
  isDateInFiscalYear(date: Date, fiscalYear: number): boolean {
    const range = this.getFiscalYearRange(fiscalYear);
    return date >= range.start && date <= range.end;
  }

  /**
   * Check if date is in fiscal period
   */
  isDateInFiscalPeriod(date: Date, fiscalYear: number, period: number): boolean {
    const range = this.getFiscalPeriodRange(fiscalYear, period);
    return date >= range.start && date <= range.end;
  }

  /**
   * Get all fiscal periods for a year
   */
  getFiscalPeriodsForYear(fiscalYear: number): Array<{
    period: number;
    name: string;
    start: Date;
    end: Date;
  }> {
    const periods: Array<{
      period: number;
      name: string;
      start: Date;
      end: Date;
    }> = [];

    for (let i = 1; i <= this.settings.periodsPerYear; i++) {
      const range = this.getFiscalPeriodRange(fiscalYear, i);
      periods.push({
        period: i,
        name: this.getFiscalPeriodName(i),
        start: range.start,
        end: range.end
      });
    }

    return periods;
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
    console.log('[FiscalCalendar] Cache cleared');
  }

  /**
   * Helper: Get months difference between two dates
   */
  private getMonthsDifference(startDate: Date, endDate: Date): number {
    const yearDiff = endDate.getFullYear() - startDate.getFullYear();
    const monthDiff = endDate.getMonth() - startDate.getMonth();
    return yearDiff * 12 + monthDiff;
  }

  /**
   * Helper: Get custom fiscal period
   */
  private getCustomFiscalPeriod(date: Date): number {
    if (!this.settings.customPeriods) {
      return 1;
    }

    const fiscalYear = this.getFiscalYear(date);
    const fiscalYearStart = this.getFiscalYearStart(fiscalYear);

    for (let i = 0; i < this.settings.customPeriods.length; i++) {
      const period = this.settings.customPeriods[i];
      const periodStart = new Date(
        fiscalYearStart.getFullYear(),
        period.startMonth - 1,
        period.startDay
      );
      const periodEnd = new Date(
        fiscalYearStart.getFullYear(),
        period.endMonth - 1,
        period.endDay,
        23, 59, 59, 999
      );

      if (date >= periodStart && date <= periodEnd) {
        return period.periodNumber;
      }
    }

    return 1;
  }

  /**
   * Helper: Get custom fiscal period start
   */
  private getCustomFiscalPeriodStart(fiscalYear: number, period: number): Date {
    if (!this.settings.customPeriods) {
      return this.getFiscalYearStart(fiscalYear);
    }

    const periodDef = this.settings.customPeriods.find(p => p.periodNumber === period);
    if (!periodDef) {
      return this.getFiscalYearStart(fiscalYear);
    }

    const fiscalYearStart = this.getFiscalYearStart(fiscalYear);
    return new Date(
      fiscalYearStart.getFullYear(),
      periodDef.startMonth - 1,
      periodDef.startDay,
      0, 0, 0, 0
    );
  }

  /**
   * Helper: Get custom fiscal period end
   */
  private getCustomFiscalPeriodEnd(fiscalYear: number, period: number): Date {
    if (!this.settings.customPeriods) {
      return this.getFiscalYearEnd(fiscalYear);
    }

    const periodDef = this.settings.customPeriods.find(p => p.periodNumber === period);
    if (!periodDef) {
      return this.getFiscalYearEnd(fiscalYear);
    }

    const fiscalYearStart = this.getFiscalYearStart(fiscalYear);
    return new Date(
      fiscalYearStart.getFullYear(),
      periodDef.endMonth - 1,
      periodDef.endDay,
      23, 59, 59, 999
    );
  }
}

// Export singleton instance
export const fiscalCalendarService = new FiscalCalendarService();

// Export class for testing
export { FiscalCalendarService };

// Made with Bob
