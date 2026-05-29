/**
 * Performance Monitor Service
 * Tracks and logs query execution metrics
 */

export interface IQueryExecution {
  id: string;
  entityName: string;
  fetchXml: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  recordCount?: number;
  dataTransferred?: number; // bytes
  cacheHit: boolean;
  success: boolean;
  error?: string;
  userId?: string;
}

export interface IPerformanceMetrics {
  totalQueries: number;
  successfulQueries: number;
  failedQueries: number;
  averageExecutionTime: number;
  totalExecutionTime: number;
  cacheHitRate: number;
  totalRecordsRetrieved: number;
  totalDataTransferred: number;
  slowestQuery?: IQueryExecution;
  fastestQuery?: IQueryExecution;
}

export interface IPerformanceAlert {
  type: 'slow_query' | 'large_result' | 'high_failure_rate' | 'cache_miss';
  severity: 'warning' | 'error';
  message: string;
  timestamp: number;
  queryId?: string;
  details?: any;
}

class PerformanceMonitor {
  private executions: Map<string, IQueryExecution>;
  private alerts: IPerformanceAlert[];
  private maxExecutions: number;
  private slowQueryThreshold: number; // milliseconds
  private largeResultThreshold: number; // record count

  constructor() {
    this.executions = new Map();
    this.alerts = [];
    this.maxExecutions = 1000; // Keep last 1000 executions
    this.slowQueryThreshold = 10000; // 10 seconds
    this.largeResultThreshold = 10000; // 10k records
  }

  /**
   * Start tracking a query execution
   */
  startQuery(entityName: string, fetchXml: string, userId?: string): string {
    const id = this.generateId();
    const execution: IQueryExecution = {
      id,
      entityName,
      fetchXml,
      startTime: Date.now(),
      cacheHit: false,
      success: false,
      userId
    };

    this.executions.set(id, execution);
    this.trimExecutions();

    return id;
  }

  /**
   * End tracking a query execution
   */
  endQuery(
    id: string,
    success: boolean,
    recordCount?: number,
    dataTransferred?: number,
    cacheHit = false,
    error?: string
  ): void {
    const execution = this.executions.get(id);
    if (!execution) return;

    const endTime = Date.now();
    const duration = endTime - execution.startTime;

    execution.endTime = endTime;
    execution.duration = duration;
    execution.recordCount = recordCount;
    execution.dataTransferred = dataTransferred;
    execution.cacheHit = cacheHit;
    execution.success = success;
    execution.error = error;

    // Check for alerts
    this.checkForAlerts(execution);

    console.log(`[Performance] Query ${id} completed in ${duration}ms (${recordCount || 0} records)`);
  }

  /**
   * Get current performance metrics
   */
  getMetrics(): IPerformanceMetrics {
    const executions = Array.from(this.executions.values())
      .filter(e => e.endTime !== undefined);

    const totalQueries = executions.length;
    const successfulQueries = executions.filter(e => e.success).length;
    const failedQueries = executions.filter(e => !e.success).length;

    const durations = executions.map(e => e.duration || 0);
    const totalExecutionTime = durations.reduce((sum, d) => sum + d, 0);
    const averageExecutionTime = totalQueries > 0 ? totalExecutionTime / totalQueries : 0;

    const cacheHits = executions.filter(e => e.cacheHit).length;
    const cacheHitRate = totalQueries > 0 ? cacheHits / totalQueries : 0;

    const totalRecordsRetrieved = executions.reduce((sum, e) => sum + (e.recordCount || 0), 0);
    const totalDataTransferred = executions.reduce((sum, e) => sum + (e.dataTransferred || 0), 0);

    const slowestQuery = executions.reduce((max, e) => 
      (e.duration || 0) > (max.duration || 0) ? e : max, 
      executions[0]
    );

    const fastestQuery = executions.reduce((min, e) => 
      (e.duration || 0) < (min.duration || 0) ? e : min, 
      executions[0]
    );

    return {
      totalQueries,
      successfulQueries,
      failedQueries,
      averageExecutionTime,
      totalExecutionTime,
      cacheHitRate,
      totalRecordsRetrieved,
      totalDataTransferred,
      slowestQuery,
      fastestQuery
    };
  }

  /**
   * Get recent query executions
   */
  getRecentExecutions(count = 10): IQueryExecution[] {
    return Array.from(this.executions.values())
      .filter(e => e.endTime !== undefined)
      .sort((a, b) => (b.startTime || 0) - (a.startTime || 0))
      .slice(0, count);
  }

  /**
   * Get slowest queries
   */
  getSlowestQueries(count = 10): IQueryExecution[] {
    return Array.from(this.executions.values())
      .filter(e => e.duration !== undefined)
      .sort((a, b) => (b.duration || 0) - (a.duration || 0))
      .slice(0, count);
  }

  /**
   * Get most frequent queries
   */
  getMostFrequentQueries(count = 10): Array<{ entityName: string; count: number }> {
    const frequency = new Map<string, number>();

    for (const execution of this.executions.values()) {
      const current = frequency.get(execution.entityName) || 0;
      frequency.set(execution.entityName, current + 1);
    }

    return Array.from(frequency.entries())
      .map(([entityName, count]) => ({ entityName, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, count);
  }

  /**
   * Get performance alerts
   */
  getAlerts(limit = 50): IPerformanceAlert[] {
    return this.alerts.slice(-limit);
  }

  /**
   * Clear alerts
   */
  clearAlerts(): void {
    this.alerts = [];
  }

  /**
   * Get performance trends
   */
  getTrends(intervalMinutes = 5): Array<{
    timestamp: number;
    averageTime: number;
    queryCount: number;
    cacheHitRate: number;
  }> {
    const now = Date.now();
    const intervalMs = intervalMinutes * 60 * 1000;
    const intervals = new Map<number, IQueryExecution[]>();

    // Group executions by interval
    for (const execution of this.executions.values()) {
      if (!execution.endTime) continue;

      const intervalStart = Math.floor(execution.startTime / intervalMs) * intervalMs;
      const group = intervals.get(intervalStart) || [];
      group.push(execution);
      intervals.set(intervalStart, group);
    }

    // Calculate metrics for each interval
    return Array.from(intervals.entries())
      .map(([timestamp, executions]) => {
        const durations = executions.map(e => e.duration || 0);
        const averageTime = durations.reduce((sum, d) => sum + d, 0) / durations.length;
        const cacheHits = executions.filter(e => e.cacheHit).length;
        const cacheHitRate = cacheHits / executions.length;

        return {
          timestamp,
          averageTime,
          queryCount: executions.length,
          cacheHitRate
        };
      })
      .sort((a, b) => a.timestamp - b.timestamp);
  }

  /**
   * Export execution data
   */
  exportData(): IQueryExecution[] {
    return Array.from(this.executions.values());
  }

  /**
   * Clear all execution data
   */
  clear(): void {
    this.executions.clear();
    this.alerts = [];
  }

  /**
   * Update configuration
   */
  updateConfig(config: {
    maxExecutions?: number;
    slowQueryThreshold?: number;
    largeResultThreshold?: number;
  }): void {
    if (config.maxExecutions !== undefined) {
      this.maxExecutions = config.maxExecutions;
    }
    if (config.slowQueryThreshold !== undefined) {
      this.slowQueryThreshold = config.slowQueryThreshold;
    }
    if (config.largeResultThreshold !== undefined) {
      this.largeResultThreshold = config.largeResultThreshold;
    }
  }

  /**
   * Check for performance alerts
   */
  private checkForAlerts(execution: IQueryExecution): void {
    // Slow query alert
    if (execution.duration && execution.duration > this.slowQueryThreshold) {
      this.addAlert({
        type: 'slow_query',
        severity: 'warning',
        message: `Slow query detected: ${execution.entityName} took ${execution.duration}ms`,
        timestamp: Date.now(),
        queryId: execution.id,
        details: { duration: execution.duration, entityName: execution.entityName }
      });
    }

    // Large result set alert
    if (execution.recordCount && execution.recordCount > this.largeResultThreshold) {
      this.addAlert({
        type: 'large_result',
        severity: 'warning',
        message: `Large result set: ${execution.recordCount} records returned`,
        timestamp: Date.now(),
        queryId: execution.id,
        details: { recordCount: execution.recordCount, entityName: execution.entityName }
      });
    }

    // Cache miss on repeated query
    if (!execution.cacheHit && this.isRepeatedQuery(execution)) {
      this.addAlert({
        type: 'cache_miss',
        severity: 'warning',
        message: `Cache miss on repeated query: ${execution.entityName}`,
        timestamp: Date.now(),
        queryId: execution.id,
        details: { entityName: execution.entityName }
      });
    }

    // Check failure rate
    this.checkFailureRate();
  }

  /**
   * Add an alert
   */
  private addAlert(alert: IPerformanceAlert): void {
    this.alerts.push(alert);
    
    // Keep only last 100 alerts
    if (this.alerts.length > 100) {
      this.alerts = this.alerts.slice(-100);
    }

    console.warn(`[Performance Alert] ${alert.message}`);
  }

  /**
   * Check if query is repeated
   */
  private isRepeatedQuery(execution: IQueryExecution): boolean {
    const recentExecutions = Array.from(this.executions.values())
      .filter(e => 
        e.id !== execution.id &&
        e.entityName === execution.entityName &&
        e.startTime > execution.startTime - 60000 // Within last minute
      );

    return recentExecutions.length > 0;
  }

  /**
   * Check failure rate and alert if high
   */
  private checkFailureRate(): void {
    const recentExecutions = Array.from(this.executions.values())
      .filter(e => e.endTime && e.startTime > Date.now() - 300000) // Last 5 minutes
      .slice(-20); // Last 20 queries

    if (recentExecutions.length < 10) return;

    const failures = recentExecutions.filter(e => !e.success).length;
    const failureRate = failures / recentExecutions.length;

    if (failureRate > 0.3) { // More than 30% failure rate
      this.addAlert({
        type: 'high_failure_rate',
        severity: 'error',
        message: `High failure rate detected: ${(failureRate * 100).toFixed(1)}%`,
        timestamp: Date.now(),
        details: { failureRate, recentQueries: recentExecutions.length }
      });
    }
  }

  /**
   * Trim executions to max limit
   */
  private trimExecutions(): void {
    if (this.executions.size > this.maxExecutions) {
      const entries = Array.from(this.executions.entries())
        .sort((a, b) => a[1].startTime - b[1].startTime);

      const toRemove = entries.slice(0, entries.length - this.maxExecutions);
      toRemove.forEach(([id]) => this.executions.delete(id));
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `query_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Singleton instance
export const performanceMonitor = new PerformanceMonitor();

// Made with Bob
