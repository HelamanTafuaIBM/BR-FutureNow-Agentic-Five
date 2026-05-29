/**
 * Tests for Fiscal Calendar Service
 */

import { FiscalCalendarService } from './fiscalCalendarService';
import { IFiscalCalendarSettings } from '../types/dateOperators';

describe('FiscalCalendarService', () => {
  let service: FiscalCalendarService;

  beforeEach(() => {
    service = new FiscalCalendarService();
  });

  describe('loadFiscalSettings', () => {
    it('should load default fiscal settings', async () => {
      const settings = await service.loadFiscalSettings();
      expect(settings).toBeDefined();
      expect(settings.fiscalYearStartMonth).toBe(1);
      expect(settings.fiscalYearStartDay).toBe(1);
      expect(settings.fiscalPeriodType).toBe('quarterly');
    });

    it('should cache settings', async () => {
      const settings1 = await service.loadFiscalSettings();
      const settings2 = await service.loadFiscalSettings();
      expect(settings1).toEqual(settings2);
    });
  });

  describe('updateSettings', () => {
    it('should update fiscal settings', () => {
      const newSettings: Partial<IFiscalCalendarSettings> = {
        fiscalYearStartMonth: 7,
        fiscalYearStartDay: 1
      };
      service.updateSettings(newSettings);
      const settings = service.getSettings();
      expect(settings.fiscalYearStartMonth).toBe(7);
      expect(settings.fiscalYearStartDay).toBe(1);
    });

    it('should clear cache on update', async () => {
      await service.loadFiscalSettings();
      service.updateSettings({ fiscalYearStartMonth: 7 });
      // Cache should be cleared
      expect(service.getSettings().fiscalYearStartMonth).toBe(7);
    });
  });

  describe('getFiscalYear', () => {
    it('should calculate fiscal year for calendar year start', () => {
      const date = new Date('2024-06-15');
      const fiscalYear = service.getFiscalYear(date);
      expect(fiscalYear).toBe(2025);
    });

    it('should handle dates before fiscal year start', () => {
      service.updateSettings({
        fiscalYearStartMonth: 7,
        fiscalYearStartDay: 1
      });
      const date = new Date('2024-03-15');
      const fiscalYear = service.getFiscalYear(date);
      expect(fiscalYear).toBe(2024);
    });

    it('should handle dates after fiscal year start', () => {
      service.updateSettings({
        fiscalYearStartMonth: 7,
        fiscalYearStartDay: 1
      });
      const date = new Date('2024-09-15');
      const fiscalYear = service.getFiscalYear(date);
      expect(fiscalYear).toBe(2025);
    });
  });

  describe('getFiscalYearRange', () => {
    it('should get fiscal year date range', () => {
      const { start, end } = service.getFiscalYearRange(2024);
      expect(start.getFullYear()).toBe(2023);
      expect(start.getMonth()).toBe(0); // January
      expect(end.getFullYear()).toBe(2023);
      expect(end.getMonth()).toBe(11); // December
    });

    it('should handle custom fiscal year start', () => {
      service.updateSettings({
        fiscalYearStartMonth: 7,
        fiscalYearStartDay: 1
      });
      const { start, end } = service.getFiscalYearRange(2024);
      expect(start.getMonth()).toBe(6); // July
      expect(end.getMonth()).toBe(5); // June
    });
  });

  describe('getFiscalPeriod', () => {
    it('should calculate fiscal period for quarterly', () => {
      const date1 = new Date('2024-02-15');
      const period1 = service.getFiscalPeriod(date1);
      expect(period1).toBe(1);

      const date2 = new Date('2024-05-15');
      const period2 = service.getFiscalPeriod(date2);
      expect(period2).toBe(2);
    });

    it('should calculate fiscal period for monthly', () => {
      service.updateSettings({ fiscalPeriodType: 'monthly' });
      const date = new Date('2024-03-15');
      const period = service.getFiscalPeriod(date);
      expect(period).toBeGreaterThanOrEqual(1);
      expect(period).toBeLessThanOrEqual(12);
    });
  });

  describe('getFiscalPeriodRange', () => {
    it('should get fiscal period date range for quarterly', () => {
      const { start, end } = service.getFiscalPeriodRange(2024, 1);
      expect(start).toBeInstanceOf(Date);
      expect(end).toBeInstanceOf(Date);
      expect(end.getTime()).toBeGreaterThan(start.getTime());
    });

    it('should get correct quarter ranges', () => {
      const q1 = service.getFiscalPeriodRange(2024, 1);
      const q2 = service.getFiscalPeriodRange(2024, 2);
      expect(q2.start.getTime()).toBeGreaterThan(q1.end.getTime());
    });
  });

  describe('getCurrentFiscalYear', () => {
    it('should get current fiscal year', () => {
      const fiscalYear = service.getCurrentFiscalYear();
      expect(fiscalYear).toBeGreaterThan(2020);
      expect(fiscalYear).toBeLessThan(2100);
    });
  });

  describe('getCurrentFiscalPeriod', () => {
    it('should get current fiscal period', () => {
      const period = service.getCurrentFiscalPeriod();
      expect(period).toBeGreaterThanOrEqual(1);
      expect(period).toBeLessThanOrEqual(4);
    });
  });

  describe('getFiscalPeriodName', () => {
    it('should get quarterly period names', () => {
      expect(service.getFiscalPeriodName(1)).toBe('Q1');
      expect(service.getFiscalPeriodName(2)).toBe('Q2');
      expect(service.getFiscalPeriodName(3)).toBe('Q3');
      expect(service.getFiscalPeriodName(4)).toBe('Q4');
    });

    it('should get monthly period names', () => {
      service.updateSettings({ fiscalPeriodType: 'monthly' });
      expect(service.getFiscalPeriodName(1)).toBe('January');
      expect(service.getFiscalPeriodName(6)).toBe('June');
      expect(service.getFiscalPeriodName(12)).toBe('December');
    });
  });

  describe('isDateInFiscalYear', () => {
    it('should check if date is in fiscal year', () => {
      const date = new Date('2024-06-15');
      const fiscalYear = service.getFiscalYear(date);
      expect(service.isDateInFiscalYear(date, fiscalYear)).toBe(true);
      expect(service.isDateInFiscalYear(date, fiscalYear + 1)).toBe(false);
    });
  });

  describe('isDateInFiscalPeriod', () => {
    it('should check if date is in fiscal period', () => {
      const date = new Date('2024-02-15');
      const fiscalYear = service.getFiscalYear(date);
      const period = service.getFiscalPeriod(date);
      expect(service.isDateInFiscalPeriod(date, fiscalYear, period)).toBe(true);
      expect(service.isDateInFiscalPeriod(date, fiscalYear, period + 1)).toBe(false);
    });
  });

  describe('getFiscalPeriodsForYear', () => {
    it('should get all fiscal periods for a year', () => {
      const periods = service.getFiscalPeriodsForYear(2024);
      expect(periods).toHaveLength(4);
      expect(periods[0].period).toBe(1);
      expect(periods[3].period).toBe(4);
    });

    it('should include period names and ranges', () => {
      const periods = service.getFiscalPeriodsForYear(2024);
      periods.forEach(period => {
        expect(period.name).toBeDefined();
        expect(period.start).toBeInstanceOf(Date);
        expect(period.end).toBeInstanceOf(Date);
        expect(period.end.getTime()).toBeGreaterThan(period.start.getTime());
      });
    });
  });

  describe('clearCache', () => {
    it('should clear cache', async () => {
      await service.loadFiscalSettings();
      service.clearCache();
      // Cache should be cleared, but we can't directly test it
      // Just ensure it doesn't throw
      expect(() => service.clearCache()).not.toThrow();
    });
  });
});

// Made with Bob
