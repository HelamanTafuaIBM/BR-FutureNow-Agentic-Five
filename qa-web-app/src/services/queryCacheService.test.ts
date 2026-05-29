/**
 * Query Cache Service Tests
 */

import { queryCacheService, generateQueryCacheKey, generateMetadataCacheKey } from './queryCacheService';

describe('QueryCacheService', () => {
  beforeEach(() => {
    queryCacheService.clear();
  });

  describe('Basic Operations', () => {
    it('should set and get values', () => {
      const key = 'test-key';
      const value = { data: 'test' };

      queryCacheService.set(key, value);
      const retrieved = queryCacheService.get(key);

      expect(retrieved).toEqual(value);
    });

    it('should return null for non-existent keys', () => {
      const result = queryCacheService.get('non-existent');
      expect(result).toBeNull();
    });

    it('should check if key exists', () => {
      const key = 'test-key';
      queryCacheService.set(key, 'value');

      expect(queryCacheService.has(key)).toBe(true);
      expect(queryCacheService.has('non-existent')).toBe(false);
    });

    it('should delete entries', () => {
      const key = 'test-key';
      queryCacheService.set(key, 'value');

      expect(queryCacheService.has(key)).toBe(true);
      queryCacheService.delete(key);
      expect(queryCacheService.has(key)).toBe(false);
    });

    it('should clear all entries', () => {
      queryCacheService.set('key1', 'value1');
      queryCacheService.set('key2', 'value2');

      queryCacheService.clear();

      expect(queryCacheService.has('key1')).toBe(false);
      expect(queryCacheService.has('key2')).toBe(false);
    });
  });

  describe('TTL (Time To Live)', () => {
    it('should expire entries after TTL', async () => {
      const key = 'test-key';
      const value = 'test-value';
      const ttl = 100; // 100ms

      queryCacheService.set(key, value, ttl);
      expect(queryCacheService.get(key)).toBe(value);

      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 150));

      expect(queryCacheService.get(key)).toBeNull();
    });

    it('should not expire entries before TTL', async () => {
      const key = 'test-key';
      const value = 'test-value';
      const ttl = 1000; // 1 second

      queryCacheService.set(key, value, ttl);

      // Wait less than TTL
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(queryCacheService.get(key)).toBe(value);
    });

    it('should use default TTL when not specified', () => {
      const key = 'test-key';
      queryCacheService.set(key, 'value');

      const info = queryCacheService.getEntryInfo(key);
      expect(info).not.toBeNull();
      expect(info!.ttl).toBeGreaterThan(0);
    });
  });

  describe('Pattern Invalidation', () => {
    it('should invalidate entries matching string pattern', () => {
      queryCacheService.set('query:entity1:hash1', 'value1');
      queryCacheService.set('query:entity1:hash2', 'value2');
      queryCacheService.set('query:entity2:hash1', 'value3');

      const count = queryCacheService.invalidatePattern('query:entity1:');

      expect(count).toBe(2);
      expect(queryCacheService.has('query:entity1:hash1')).toBe(false);
      expect(queryCacheService.has('query:entity1:hash2')).toBe(false);
      expect(queryCacheService.has('query:entity2:hash1')).toBe(true);
    });

    it('should invalidate entries matching regex pattern', () => {
      queryCacheService.set('query:entity1:hash1', 'value1');
      queryCacheService.set('metadata:entity1:attributes', 'value2');
      queryCacheService.set('query:entity2:hash1', 'value3');

      const count = queryCacheService.invalidatePattern(/^query:entity1:/);

      expect(count).toBe(1);
      expect(queryCacheService.has('query:entity1:hash1')).toBe(false);
      expect(queryCacheService.has('metadata:entity1:attributes')).toBe(true);
    });

    it('should invalidate entity-specific entries', () => {
      queryCacheService.set('query:brcicls_appointment:hash1', 'value1');
      queryCacheService.set('query:brcicls_appointment:hash2', 'value2');
      queryCacheService.set('query:brcicls_client:hash1', 'value3');

      const count = queryCacheService.invalidateEntity('brcicls_appointment');

      expect(count).toBe(2);
      expect(queryCacheService.has('query:brcicls_client:hash1')).toBe(true);
    });
  });

  describe('Statistics', () => {
    it('should track cache statistics', () => {
      queryCacheService.set('key1', 'value1');
      queryCacheService.set('key2', 'value2');

      queryCacheService.get('key1'); // Hit
      queryCacheService.get('key1'); // Hit
      queryCacheService.get('non-existent'); // Miss

      const stats = queryCacheService.getStats();

      expect(stats.totalEntries).toBe(2);
      expect(stats.totalHits).toBe(2);
      expect(stats.totalMisses).toBe(1);
      expect(stats.hitRate).toBeCloseTo(0.667, 2);
    });

    it('should calculate cache size', () => {
      const largeValue = { data: 'x'.repeat(1000) };
      queryCacheService.set('key1', largeValue);

      const stats = queryCacheService.getStats();
      expect(stats.totalSize).toBeGreaterThan(0);
    });

    it('should track oldest and newest entries', () => {
      queryCacheService.set('key1', 'value1');
      queryCacheService.set('key2', 'value2');

      const stats = queryCacheService.getStats();
      expect(stats.oldestEntry).toBeDefined();
      expect(stats.newestEntry).toBeDefined();
      expect(stats.newestEntry!).toBeGreaterThanOrEqual(stats.oldestEntry!);
    });
  });

  describe('Cleanup', () => {
    it('should clean up expired entries', async () => {
      queryCacheService.set('key1', 'value1', 100);
      queryCacheService.set('key2', 'value2', 10000);

      await new Promise(resolve => setTimeout(resolve, 150));

      const cleaned = queryCacheService.cleanup();

      expect(cleaned).toBe(1);
      expect(queryCacheService.has('key1')).toBe(false);
      expect(queryCacheService.has('key2')).toBe(true);
    });
  });

  describe('Entry Info', () => {
    it('should get entry information', () => {
      const key = 'test-key';
      queryCacheService.set(key, 'value', 5000);

      const info = queryCacheService.getEntryInfo(key);

      expect(info).not.toBeNull();
      expect(info!.key).toBe(key);
      expect(info!.ttl).toBe(5000);
      expect(info!.hits).toBe(0);
      expect(info!.size).toBeGreaterThan(0);
    });

    it('should track hit count', () => {
      const key = 'test-key';
      queryCacheService.set(key, 'value');

      queryCacheService.get(key);
      queryCacheService.get(key);
      queryCacheService.get(key);

      const info = queryCacheService.getEntryInfo(key);
      expect(info!.hits).toBe(3);
    });
  });

  describe('Configuration', () => {
    it('should update configuration', () => {
      const newConfig = {
        maxSize: 100 * 1024 * 1024,
        defaultTTL: 10 * 60 * 1000
      };

      queryCacheService.updateConfig(newConfig);
      const config = queryCacheService.getConfig();

      expect(config.maxSize).toBe(newConfig.maxSize);
      expect(config.defaultTTL).toBe(newConfig.defaultTTL);
    });
  });

  describe('Cache Key Generation', () => {
    it('should generate consistent query cache keys', () => {
      const entityName = 'brcicls_appointment';
      const fetchXml = '<fetch><entity name="brcicls_appointment"/></fetch>';

      const key1 = generateQueryCacheKey(entityName, fetchXml);
      const key2 = generateQueryCacheKey(entityName, fetchXml);

      expect(key1).toBe(key2);
      expect(key1).toContain('query:');
      expect(key1).toContain(entityName);
    });

    it('should generate different keys for different queries', () => {
      const entityName = 'brcicls_appointment';
      const fetchXml1 = '<fetch><entity name="brcicls_appointment"/></fetch>';
      const fetchXml2 = '<fetch><entity name="brcicls_client"/></fetch>';

      const key1 = generateQueryCacheKey(entityName, fetchXml1);
      const key2 = generateQueryCacheKey(entityName, fetchXml2);

      expect(key1).not.toBe(key2);
    });

    it('should generate metadata cache keys', () => {
      const entityName = 'brcicls_appointment';
      
      const entityKey = generateMetadataCacheKey(entityName, 'entity');
      const attributesKey = generateMetadataCacheKey(entityName, 'attributes');
      const relationshipsKey = generateMetadataCacheKey(entityName, 'relationships');

      expect(entityKey).toContain('metadata:');
      expect(entityKey).toContain(entityName);
      expect(entityKey).toContain('entity');

      expect(entityKey).not.toBe(attributesKey);
      expect(attributesKey).not.toBe(relationshipsKey);
    });
  });

  describe('Eviction', () => {
    it('should evict LRU entries when max entries exceeded', () => {
      queryCacheService.updateConfig({ maxEntries: 3 });

      queryCacheService.set('key1', 'value1');
      queryCacheService.set('key2', 'value2');
      queryCacheService.set('key3', 'value3');
      queryCacheService.set('key4', 'value4'); // Should evict key1

      expect(queryCacheService.has('key1')).toBe(false);
      expect(queryCacheService.has('key2')).toBe(true);
      expect(queryCacheService.has('key3')).toBe(true);
      expect(queryCacheService.has('key4')).toBe(true);
    });
  });
});

// Made with Bob
