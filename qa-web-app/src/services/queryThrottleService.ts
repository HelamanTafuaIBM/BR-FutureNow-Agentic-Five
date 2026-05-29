/**
 * Query Throttle Service
 * Manages concurrent query execution and queuing
 */

export interface IQueuedQuery {
  id: string;
  entityName: string;
  fetchXml: string;
  priority: number;
  timestamp: number;
  resolve: (result: any) => void;
  reject: (error: any) => void;
}

export interface IThrottleConfig {
  maxConcurrent: number;
  enableQueue: boolean;
  maxQueueSize: number;
  queueTimeout: number; // milliseconds
}

export interface IThrottleStats {
  activeQueries: number;
  queuedQueries: number;
  completedQueries: number;
  cancelledQueries: number;
  timedOutQueries: number;
  averageWaitTime: number;
}

class QueryThrottleService {
  private config: IThrottleConfig;
  private activeQueries: Map<string, IQueuedQuery>;
  private queue: IQueuedQuery[];
  private stats: {
    completed: number;
    cancelled: number;
    timedOut: number;
    totalWaitTime: number;
  };

  constructor(config?: Partial<IThrottleConfig>) {
    this.config = {
      maxConcurrent: 5,
      enableQueue: true,
      maxQueueSize: 50,
      queueTimeout: 30000, // 30 seconds
      ...config
    };
    this.activeQueries = new Map();
    this.queue = [];
    this.stats = {
      completed: 0,
      cancelled: 0,
      timedOut: 0,
      totalWaitTime: 0
    };
  }

  /**
   * Execute a query with throttling
   */
  async executeQuery<T>(
    entityName: string,
    fetchXml: string,
    executor: () => Promise<T>,
    priority = 0
  ): Promise<T> {
    // Check if we can execute immediately
    if (this.activeQueries.size < this.config.maxConcurrent) {
      return this.executeImmediately(entityName, fetchXml, executor);
    }

    // Queue if enabled
    if (this.config.enableQueue) {
      return this.queueQuery(entityName, fetchXml, executor, priority);
    }

    // Reject if queue is disabled
    throw new Error('Query throttle limit reached and queuing is disabled');
  }

  /**
   * Cancel a queued query
   */
  cancelQuery(queryId: string): boolean {
    const index = this.queue.findIndex(q => q.id === queryId);
    if (index === -1) return false;

    const query = this.queue[index];
    this.queue.splice(index, 1);
    query.reject(new Error('Query cancelled'));
    this.stats.cancelled++;

    console.log(`[Throttle] Query ${queryId} cancelled`);
    return true;
  }

  /**
   * Cancel all queued queries
   */
  cancelAllQueued(): number {
    const count = this.queue.length;
    
    this.queue.forEach(query => {
      query.reject(new Error('All queries cancelled'));
    });

    this.queue = [];
    this.stats.cancelled += count;

    console.log(`[Throttle] Cancelled ${count} queued queries`);
    return count;
  }

  /**
   * Get current throttle statistics
   */
  getStats(): IThrottleStats {
    const totalCompleted = this.stats.completed + this.stats.cancelled + this.stats.timedOut;
    const averageWaitTime = totalCompleted > 0 
      ? this.stats.totalWaitTime / totalCompleted 
      : 0;

    return {
      activeQueries: this.activeQueries.size,
      queuedQueries: this.queue.length,
      completedQueries: this.stats.completed,
      cancelledQueries: this.stats.cancelled,
      timedOutQueries: this.stats.timedOut,
      averageWaitTime
    };
  }

  /**
   * Get queued queries
   */
  getQueuedQueries(): Array<{
    id: string;
    entityName: string;
    priority: number;
    waitTime: number;
  }> {
    const now = Date.now();
    return this.queue.map(q => ({
      id: q.id,
      entityName: q.entityName,
      priority: q.priority,
      waitTime: now - q.timestamp
    }));
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<IThrottleConfig>): void {
    this.config = { ...this.config, ...config };
    
    // Process queue if concurrent limit increased
    this.processQueue();
  }

  /**
   * Get current configuration
   */
  getConfig(): IThrottleConfig {
    return { ...this.config };
  }

  /**
   * Clear all statistics
   */
  clearStats(): void {
    this.stats = {
      completed: 0,
      cancelled: 0,
      timedOut: 0,
      totalWaitTime: 0
    };
  }

  /**
   * Execute query immediately
   */
  private async executeImmediately<T>(
    entityName: string,
    fetchXml: string,
    executor: () => Promise<T>
  ): Promise<T> {
    const id = this.generateId();
    const startTime = Date.now();

    const query: IQueuedQuery = {
      id,
      entityName,
      fetchXml,
      priority: 0,
      timestamp: startTime,
      resolve: () => {},
      reject: () => {}
    };

    this.activeQueries.set(id, query);

    try {
      const result = await executor();
      this.stats.completed++;
      this.stats.totalWaitTime += Date.now() - startTime;
      return result;
    } finally {
      this.activeQueries.delete(id);
      this.processQueue();
    }
  }

  /**
   * Queue a query for later execution
   */
  private queueQuery<T>(
    entityName: string,
    fetchXml: string,
    executor: () => Promise<T>,
    priority: number
  ): Promise<T> {
    // Check queue size limit
    if (this.queue.length >= this.config.maxQueueSize) {
      throw new Error('Query queue is full');
    }

    const id = this.generateId();
    const timestamp = Date.now();

    return new Promise<T>((resolve, reject) => {
      const query: IQueuedQuery = {
        id,
        entityName,
        fetchXml,
        priority,
        timestamp,
        resolve: async () => {
          try {
            const result = await executor();
            this.stats.completed++;
            this.stats.totalWaitTime += Date.now() - timestamp;
            resolve(result);
          } catch (error) {
            reject(error);
          } finally {
            this.activeQueries.delete(id);
            this.processQueue();
          }
        },
        reject
      };

      // Add to queue with priority sorting
      this.queue.push(query);
      this.queue.sort((a, b) => b.priority - a.priority);

      // Set timeout
      setTimeout(() => {
        const index = this.queue.findIndex(q => q.id === id);
        if (index !== -1) {
          this.queue.splice(index, 1);
          this.stats.timedOut++;
          reject(new Error('Query timed out in queue'));
        }
      }, this.config.queueTimeout);

      console.log(`[Throttle] Query ${id} queued (priority: ${priority})`);
    });
  }

  /**
   * Process queued queries
   */
  private processQueue(): void {
    while (
      this.queue.length > 0 &&
      this.activeQueries.size < this.config.maxConcurrent
    ) {
      const query = this.queue.shift();
      if (!query) break;

      this.activeQueries.set(query.id, query);
      query.resolve(null);

      console.log(`[Throttle] Processing queued query ${query.id}`);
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
export const queryThrottleService = new QueryThrottleService();

/**
 * Priority levels for queries
 */
export const QueryPriority = {
  LOW: 0,
  NORMAL: 5,
  HIGH: 10,
  CRITICAL: 20
} as const;

// Made with Bob
