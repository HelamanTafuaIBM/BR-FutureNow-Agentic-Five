/**
 * Performance Monitor Tests
 */

import { performanceMonitor } from './performanceMonitor';

describe('PerformanceMonitor', () => {
  beforeEach(() => {
    performanceMonitor.clear();
  });

  describe('Query Tracking', () => {
    it('should start and end query tracking', () => {
      const id = performanceMonitor.startQuery('brcicls_appointment', '<fetch/>');
      expect(id).toBeDefined();

      performanceMonitor.endQuery(id, true, 100, 1024);

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.totalQueries).toBe(1);
      expect(metrics.successfulQueries).toBe(1);
    });

    it('should track failed queries', () => {
      const id = performanceMonitor.startQuery('brcicls_appointment', '<fetch/>');
      performanceMonitor.endQuery(id, false, 0, 0, false, 'Error message');

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.failedQueries).toBe(1);
      expect(metrics.successfulQueries).toBe(0);
    });

    it('should track cache hits', () => {
      const id = performanceMonitor.startQuery('brcicls_appointment', '<fetch/>');
      performanceMonitor.endQuery(id, true, 100, 1024, true);

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.cacheHitRate).toBe(1);
    });

    it('should calculate average execution time', () => {
      const id1 = performanceMonitor.startQuery('brcicls_appointment', '<fetch/>');
      performanceMonitor.endQuery(id1, true, 100, 1024);

      const id2 = performanceMonitor.startQuery('brcicls_client', '<fetch/>');
      performanceMonitor.endQuery(id2, true, 50, 512);

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.averageExecutionTime).toBeGreaterThan(0);
      expect(metrics.totalExecutionTime).toBeGreaterThan(0);
    });
  });

  describe('Metrics', () => {
    it('should track total records retrieved', () => {
      const id1 = performanceMonitor.startQuery('brcicls_appointment', '<fetch/>');
      performanceMonitor.endQuery(id1, true, 100, 1024);

      const id2 = performanceMonitor.startQuery('brcicls_client', '<fetch/>');
      performanceMonitor.endQuery(id2, true, 50, 512);

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.totalRecordsRetrieved).toBe(150);
    });

    it('should track total data transferred', () => {
      const id1 = performanceMonitor.startQuery('brcicls_appointment', '<fetch/>');
      performanceMonitor.endQuery(id1, true, 100, 1024);

      const id2 = performanceMonitor.startQuery('brcicls_client', '<fetch/>');
      performanceMonitor.endQuery(id2, true, 50, 512);

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.totalDataTransferred).toBe(1536);
    });

    it('should identify slowest query', () => {
      const id1 = performanceMonitor.startQuery('brcicls_appointment', '<fetch/>');
      setTimeout(() => {
        performanceMonitor.endQuery(id1, true, 100, 1024);
      }, 10);

      const id2 = performanceMonitor.startQuery('brcicls_client', '<fetch/>');
      performanceMonitor.endQuery(id2, true, 50, 512);

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.slowestQuery).toBeDefined();
    });
  });

  describe('Recent Executions', () => {
    it('should get recent executions', () => {
      for (let i = 0; i < 5; i++) {
        const id = performanceMonitor.startQuery(`entity${i}`, '<fetch/>');
        performanceMonitor.endQuery(id, true, 100, 1024);
      }

      const recent = performanceMonitor.getRecentExecutions(3);
      expect(recent.length).toBe(3);
    });

    it('should order by most recent first', () => {
      const id1 = performanceMonitor.startQuery('entity1', '<fetch/>');
      performanceMonitor.endQuery(id1, true, 100, 1024);

      const id2 = performanceMonitor.startQuery('entity2', '<fetch/>');
      performanceMonitor.endQuery(id2, true, 100, 1024);

      const recent = performanceMonitor.getRecentExecutions(2);
      expect(recent[0].entityName).toBe('entity2');
      expect(recent[1].entityName).toBe('entity1');
    });
  });

  describe('Slowest Queries', () => {
    it('should get slowest queries', async () => {
      const id1 = performanceMonitor.startQuery('fast', '<fetch/>');
      performanceMonitor.endQuery(id1, true, 100, 1024);

      const id2 = performanceMonitor.startQuery('slow', '<fetch/>');
      await new Promise(resolve => setTimeout(resolve, 50));
      performanceMonitor.endQuery(id2, true, 100, 1024);

      const slowest = performanceMonitor.getSlowestQueries(2);
      expect(slowest[0].entityName).toBe('slow');
    });
  });

  describe('Frequency Analysis', () => {
    it('should track most frequent queries', () => {
      for (let i = 0; i < 5; i++) {
        const id = performanceMonitor.startQuery('brcicls_appointment', '<fetch/>');
        performanceMonitor.endQuery(id, true, 100, 1024);
      }

      for (let i = 0; i < 2; i++) {
        const id = performanceMonitor.startQuery('brcicls_client', '<fetch/>');
        performanceMonitor.endQuery(id, true, 50, 512);
      }

      const frequent = performanceMonitor.getMostFrequentQueries(2);
      expect(frequent[0].entityName).toBe('brcicls_appointment');
      expect(frequent[0].count).toBe(5);
      expect(frequent[1].entityName).toBe('brcicls_client');
      expect(frequent[1].count).toBe(2);
    });
  });

  describe('Alerts', () => {
    it('should generate slow query alert', async () => {
      performanceMonitor.updateConfig({ slowQueryThreshold: 10 });

      const id = performanceMonitor.startQuery('brcicls_appointment', '<fetch/>');
      await new Promise(resolve => setTimeout(resolve, 20));
      performanceMonitor.endQuery(id, true, 100, 1024);

      const alerts = performanceMonitor.getAlerts();
      const slowQueryAlert = alerts.find(a => a.type === 'slow_query');
      expect(slowQueryAlert).toBeDefined();
    });

    it('should generate large result alert', () => {
      performanceMonitor.updateConfig({ largeResultThreshold: 100 });

      const id = performanceMonitor.startQuery('brcicls_appointment', '<fetch/>');
      performanceMonitor.endQuery(id, true, 200, 1024);

      const alerts = performanceMonitor.getAlerts();
      const largeResultAlert = alerts.find(a => a.type === 'large_result');
      expect(largeResultAlert).toBeDefined();
    });

    it('should clear alerts', () => {
      performanceMonitor.updateConfig({ largeResultThreshold: 100 });

      const id = performanceMonitor.startQuery('brcicls_appointment', '<fetch/>');
      performanceMonitor.endQuery(id, true, 200, 1024);

      expect(performanceMonitor.getAlerts().length).toBeGreaterThan(0);

      performanceMonitor.clearAlerts();
      expect(performanceMonitor.getAlerts().length).toBe(0);
    });
  });

  describe('Trends', () => {
    it('should calculate performance trends', () => {
      for (let i = 0; i < 10; i++) {
        const id = performanceMonitor.startQuery('brcicls_appointment', '<fetch/>');
        performanceMonitor.endQuery(id, true, 100, 1024, i % 2 === 0);
      }

      const trends = performanceMonitor.getTrends(5);
      expect(trends.length).toBeGreaterThan(0);
      expect(trends[0].queryCount).toBeGreaterThan(0);
      expect(trends[0].averageTime).toBeGreaterThan(0);
    });
  });

  describe('Configuration', () => {
    it('should update configuration', () => {
      performanceMonitor.updateConfig({
        maxExecutions: 500,
        slowQueryThreshold: 5000,
        largeResultThreshold: 5000
      });

      // Configuration is internal, but we can verify it works by testing behavior
      const id = performanceMonitor.startQuery('brcicls_appointment', '<fetch/>');
      performanceMonitor.endQuery(id, true, 4000, 1024);

      const alerts = performanceMonitor.getAlerts();
      const largeResultAlert = alerts.find(a => a.type === 'large_result');
      expect(largeResultAlert).toBeUndefined(); // Should not alert since threshold is 5000
    });
  });

  describe('Data Export', () => {
    it('should export execution data', () => {
      for (let i = 0; i < 3; i++) {
        const id = performanceMonitor.startQuery(`entity${i}`, '<fetch/>');
        performanceMonitor.endQuery(id, true, 100, 1024);
      }

      const data = performanceMonitor.exportData();
      expect(data.length).toBe(3);
      expect(data[0].entityName).toBeDefined();
      expect(data[0].duration).toBeDefined();
    });
  });

  describe('Clear', () => {
    it('should clear all data', () => {
      for (let i = 0; i < 5; i++) {
        const id = performanceMonitor.startQuery('brcicls_appointment', '<fetch/>');
        performanceMonitor.endQuery(id, true, 100, 1024);
      }

      performanceMonitor.clear();

      const metrics = performanceMonitor.getMetrics();
      expect(metrics.totalQueries).toBe(0);
      expect(performanceMonitor.getAlerts().length).toBe(0);
    });
  });
});

// Made with Bob
