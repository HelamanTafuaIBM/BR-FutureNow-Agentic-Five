/**
 * Index Recommendation Service
 * Analyzes query patterns and suggests index creation
 */

import { IQueryGroup, IQueryCondition } from '../types';

export interface IIndexRecommendation {
  entityName: string;
  attributeName: string;
  reason: string;
  impact: 'high' | 'medium' | 'low';
  frequency: number; // How often this attribute is filtered
  estimatedImprovement: string;
  script?: string; // Index creation script if applicable
}

export interface IAttributeUsage {
  entityName: string;
  attributeName: string;
  filterCount: number;
  sortCount: number;
  lastUsed: number;
}

class IndexRecommendationService {
  private attributeUsage: Map<string, IAttributeUsage>;

  constructor() {
    this.attributeUsage = new Map();
  }

  /**
   * Track attribute usage in a query
   */
  trackQuery(
    entityName: string,
    conditions: IQueryGroup,
    orderBy?: Array<{ attributeName: string; direction: string }>
  ): void {
    const now = Date.now();

    // Track filtered attributes
    const allConditions = this.flattenConditions(conditions);
    allConditions.forEach(condition => {
      const key = `${condition.entityName}:${condition.attributeName}`;
      const usage = this.attributeUsage.get(key) || {
        entityName: condition.entityName,
        attributeName: condition.attributeName,
        filterCount: 0,
        sortCount: 0,
        lastUsed: now
      };

      usage.filterCount++;
      usage.lastUsed = now;
      this.attributeUsage.set(key, usage);
    });

    // Track sorted attributes
    if (orderBy) {
      orderBy.forEach(order => {
        const key = `${entityName}:${order.attributeName}`;
        const usage = this.attributeUsage.get(key) || {
          entityName,
          attributeName: order.attributeName,
          filterCount: 0,
          sortCount: 0,
          lastUsed: now
        };

        usage.sortCount++;
        usage.lastUsed = now;
        this.attributeUsage.set(key, usage);
      });
    }
  }

  /**
   * Get index recommendations based on usage patterns
   */
  getRecommendations(minUsageCount = 5): IIndexRecommendation[] {
    const recommendations: IIndexRecommendation[] = [];

    for (const usage of this.attributeUsage.values()) {
      const totalUsage = usage.filterCount + usage.sortCount;

      if (totalUsage >= minUsageCount) {
        const impact = this.calculateImpact(usage);
        const recommendation: IIndexRecommendation = {
          entityName: usage.entityName,
          attributeName: usage.attributeName,
          reason: this.generateReason(usage),
          impact,
          frequency: totalUsage,
          estimatedImprovement: this.estimateImprovement(usage),
          script: this.generateIndexScript(usage.entityName, usage.attributeName)
        };

        recommendations.push(recommendation);
      }
    }

    // Sort by impact and frequency
    return recommendations.sort((a, b) => {
      const impactOrder = { high: 3, medium: 2, low: 1 };
      const impactDiff = impactOrder[b.impact] - impactOrder[a.impact];
      if (impactDiff !== 0) return impactDiff;
      return b.frequency - a.frequency;
    });
  }

  /**
   * Get recommendations for a specific entity
   */
  getEntityRecommendations(entityName: string, minUsageCount = 5): IIndexRecommendation[] {
    return this.getRecommendations(minUsageCount)
      .filter(rec => rec.entityName === entityName);
  }

  /**
   * Get usage statistics
   */
  getUsageStats(): {
    totalAttributes: number;
    mostUsedAttributes: Array<{ entity: string; attribute: string; count: number }>;
    entitiesTracked: string[];
  } {
    const usageArray = Array.from(this.attributeUsage.values());
    const mostUsed = usageArray
      .map(u => ({
        entity: u.entityName,
        attribute: u.attributeName,
        count: u.filterCount + u.sortCount
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const entities = new Set(usageArray.map(u => u.entityName));

    return {
      totalAttributes: this.attributeUsage.size,
      mostUsedAttributes: mostUsed,
      entitiesTracked: Array.from(entities)
    };
  }

  /**
   * Clear usage tracking data
   */
  clear(): void {
    this.attributeUsage.clear();
  }

  /**
   * Clear old usage data (older than specified days)
   */
  clearOldData(daysOld = 30): number {
    const cutoffTime = Date.now() - (daysOld * 24 * 60 * 60 * 1000);
    let count = 0;

    for (const [key, usage] of this.attributeUsage.entries()) {
      if (usage.lastUsed < cutoffTime) {
        this.attributeUsage.delete(key);
        count++;
      }
    }

    return count;
  }

  /**
   * Export usage data
   */
  exportData(): IAttributeUsage[] {
    return Array.from(this.attributeUsage.values());
  }

  /**
   * Import usage data
   */
  importData(data: IAttributeUsage[]): void {
    data.forEach(usage => {
      const key = `${usage.entityName}:${usage.attributeName}`;
      this.attributeUsage.set(key, usage);
    });
  }

  /**
   * Calculate impact of creating an index
   */
  private calculateImpact(usage: IAttributeUsage): 'high' | 'medium' | 'low' {
    const totalUsage = usage.filterCount + usage.sortCount;

    if (totalUsage > 50 || usage.filterCount > 30) {
      return 'high';
    } else if (totalUsage > 20 || usage.filterCount > 10) {
      return 'medium';
    } else {
      return 'low';
    }
  }

  /**
   * Generate reason for recommendation
   */
  private generateReason(usage: IAttributeUsage): string {
    const parts: string[] = [];

    if (usage.filterCount > 0) {
      parts.push(`filtered ${usage.filterCount} times`);
    }

    if (usage.sortCount > 0) {
      parts.push(`sorted ${usage.sortCount} times`);
    }

    return `Attribute ${parts.join(' and ')}`;
  }

  /**
   * Estimate performance improvement
   */
  private estimateImprovement(usage: IAttributeUsage): string {
    const totalUsage = usage.filterCount + usage.sortCount;

    if (totalUsage > 50) {
      return '50-80% faster queries';
    } else if (totalUsage > 20) {
      return '30-50% faster queries';
    } else {
      return '10-30% faster queries';
    }
  }

  /**
   * Generate index creation script
   */
  private generateIndexScript(entityName: string, attributeName: string): string {
    // Note: Dataverse doesn't support direct index creation via API
    // This is a conceptual script for documentation purposes
    return `-- Index recommendation for ${entityName}.${attributeName}
-- Note: Dataverse indexes are managed by the platform
-- Contact your system administrator to request index creation
-- Entity: ${entityName}
-- Attribute: ${attributeName}`;
  }

  /**
   * Flatten nested condition groups
   */
  private flattenConditions(group: IQueryGroup): IQueryCondition[] {
    const conditions: IQueryCondition[] = [];
    
    conditions.push(...group.conditions);
    
    if (group.groups) {
      group.groups.forEach(nestedGroup => {
        conditions.push(...this.flattenConditions(nestedGroup));
      });
    }

    return conditions;
  }
}

// Singleton instance
export const indexRecommendationService = new IndexRecommendationService();

// Made with Bob
