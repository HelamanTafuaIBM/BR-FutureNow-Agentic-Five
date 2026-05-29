/**
 * Query Cache Service
 * Manages caching of query results, metadata, and security context
 */

export interface ICacheEntry<T> {
  key: string;
  value: T;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
  size: number; // Approximate size in bytes
  hits: number;
}

export interface ICacheStats {
  totalEntries: number;
  totalSize: number;
  hitRate: number;
  missRate: number;
  totalHits: number;
  totalMisses: number;
  oldestEntry?: number;
  newestEntry?: number;
}

export interface ICacheConfig {
  maxSize: number; // Maximum cache size in bytes
  defaultTTL: number; // Default TTL in milliseconds
  maxEntries: number; // Maximum number of entries
  enableStats: boolean;
}

class QueryCacheService {
  private cache: Map<string, ICacheEntry<any>>;
  private config: ICacheConfig;
  private stats: {
    hits: number;
    misses: number;
  };

  constructor(config?: Partial<ICacheConfig>) {
    this.cache = new Map();
    this.config = {
      maxSize: 50 * 1024 * 1024, // 50MB default
      defaultTTL: 5 * 60 * 1000, // 5 minutes default
      maxEntries: 1000,
      enableStats: true,
      ...config
    };
    this.stats = {
      hits: 0,
      misses: 0
    };
  }

  /**
   * Get value from cache
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);

    if (!entry) {
      if (this.config.enableStats) {
        this.stats.misses++;
      }
      return null;
    }

    // Check if entry has expired
    const now = Date.now();
    if (now - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      if (this.config.enableStats) {
        this.stats.misses++;
      }
      return null;
    }

    // Update hit count
    entry.hits++;
    if (this.config.enableStats) {
      this.stats.hits++;
    }

    return entry.value as T;
  }

  /**
   * Set value in cache
   */
  set<T>(key: string, value: T, ttl?: number): void {
    const entryTTL = ttl || this.config.defaultTTL;
    const size = this.estimateSize(value);

    // Check if we need to evict entries
    this.evictIfNeeded(size);

    const entry: ICacheEntry<T> = {
      key,
      value,
      timestamp: Date.now(),
      ttl: entryTTL,
      size,
      hits: 0
    };

    this.cache.set(key, entry);
  }

  /**
   * Check if key exists in cache
   */
  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;

    // Check if expired
    const now = Date.now();
    if (now - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  /**
   * Delete entry from cache
   */
  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear();
    this.stats.hits = 0;
    this.stats.misses = 0;
  }

  /**
   * Invalidate entries matching a pattern
   */
  invalidatePattern(pattern: string | RegExp): number {
    let count = 0;
    const regex = typeof pattern === 'string' ? new RegExp(pattern) : pattern;

    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
        count++;
      }
    }

    return count;
  }

  /**
   * Invalidate entries for a specific entity
   */
  invalidateEntity(entityName: string): number {
    return this.invalidatePattern(`^query:${entityName}:`);
  }

  /**
   * Get cache statistics
   */
  getStats(): ICacheStats {
    const entries = Array.from(this.cache.values());
    const totalSize = entries.reduce((sum, entry) => sum + entry.size, 0);
    const timestamps = entries.map(e => e.timestamp);

    const totalRequests = this.stats.hits + this.stats.misses;
    const hitRate = totalRequests > 0 ? this.stats.hits / totalRequests : 0;
    const missRate = totalRequests > 0 ? this.stats.misses / totalRequests : 0;

    return {
      totalEntries: this.cache.size,
      totalSize,
      hitRate,
      missRate,
      totalHits: this.stats.hits,
      totalMisses: this.stats.misses,
      oldestEntry: timestamps.length > 0 ? Math.min(...timestamps) : undefined,
      newestEntry: timestamps.length > 0 ? Math.max(...timestamps) : undefined
    };
  }

  /**
   * Clean up expired entries
   */
  cleanup(): number {
    const now = Date.now();
    let count = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
        count++;
      }
    }

    return count;
  }

  /**
   * Get all cache keys
   */
  keys(): string[] {
    return Array.from(this.cache.keys());
  }

  /**
   * Get cache entry info
   */
  getEntryInfo(key: string): Omit<ICacheEntry<any>, 'value'> | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    return {
      key: entry.key,
      timestamp: entry.timestamp,
      ttl: entry.ttl,
      size: entry.size,
      hits: entry.hits
    };
  }

  /**
   * Update cache configuration
   */
  updateConfig(config: Partial<ICacheConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  getConfig(): ICacheConfig {
    return { ...this.config };
  }

  /**
   * Evict entries if needed to make room for new entry
   */
  private evictIfNeeded(newEntrySize: number): void {
    // Check entry count limit
    if (this.cache.size >= this.config.maxEntries) {
      this.evictLRU();
    }

    // Check size limit
    const currentSize = this.getCurrentSize();
    if (currentSize + newEntrySize > this.config.maxSize) {
      this.evictUntilSize(this.config.maxSize - newEntrySize);
    }
  }

  /**
   * Evict least recently used entry
   */
  private evictLRU(): void {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;

    for (const [key, entry] of this.cache.entries()) {
      if (entry.timestamp < oldestTime) {
        oldestTime = entry.timestamp;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
    }
  }

  /**
   * Evict entries until size is below target
   */
  private evictUntilSize(targetSize: number): void {
    while (this.getCurrentSize() > targetSize && this.cache.size > 0) {
      this.evictLRU();
    }
  }

  /**
   * Get current total cache size
   */
  private getCurrentSize(): number {
    let total = 0;
    for (const entry of this.cache.values()) {
      total += entry.size;
    }
    return total;
  }

  /**
   * Estimate size of value in bytes
   */
  private estimateSize(value: any): number {
    const json = JSON.stringify(value);
    return new Blob([json]).size;
  }
}

// Singleton instance
export const queryCacheService = new QueryCacheService();

/**
 * Generate cache key for query results
 */
export function generateQueryCacheKey(
  entityName: string,
  fetchXml: string
): string {
  // Create a simple hash of the fetchXml
  const hash = simpleHash(fetchXml);
  return `query:${entityName}:${hash}`;
}

/**
 * Generate cache key for metadata
 */
export function generateMetadataCacheKey(
  entityName: string,
  type: 'entity' | 'attributes' | 'relationships'
): string {
  return `metadata:${entityName}:${type}`;
}

/**
 * Generate cache key for security context
 */
export function generateSecurityCacheKey(userId: string): string {
  return `security:${userId}`;
}

/**
 * Simple hash function for strings
 */
function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}

// Made with Bob
