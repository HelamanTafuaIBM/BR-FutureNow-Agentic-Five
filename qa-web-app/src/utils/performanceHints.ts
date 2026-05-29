/**
 * Performance Hints Utility
 * Provides query optimization suggestions and performance alerts
 */

import { IQueryGroup, IQueryCondition, ConditionOperator, LogicalOperator } from '../types';

export interface IPerformanceHint {
  type: 'warning' | 'info' | 'error';
  category: 'performance' | 'optimization' | 'best-practice';
  message: string;
  suggestion?: string;
  impact: 'low' | 'medium' | 'high';
}

/**
 * Analyze query and generate performance hints
 */
export function generatePerformanceHints(
  entityName: string,
  conditions: IQueryGroup,
  linkEntities: any[] = [],
  selectedColumns: string[] = [],
  topCount?: number
): IPerformanceHint[] {
  const hints: IPerformanceHint[] = [];

  // Check for missing TOP clause
  if (!topCount) {
    hints.push({
      type: 'warning',
      category: 'performance',
      message: 'No result limit specified',
      suggestion: 'Add a TOP clause to limit results (recommended: 5000 or less)',
      impact: 'medium'
    });
  } else if (topCount > 5000) {
    hints.push({
      type: 'warning',
      category: 'performance',
      message: `Large result set requested: ${topCount} records`,
      suggestion: 'Consider reducing the result limit or adding more filters',
      impact: 'high'
    });
  }

  // Check for no filters
  const allConditions = flattenConditions(conditions);
  if (allConditions.length === 0) {
    hints.push({
      type: 'error',
      category: 'performance',
      message: 'No filters specified - will return all records',
      suggestion: 'Add filters to reduce the result set',
      impact: 'high'
    });
  }

  // Check for leading wildcards
  allConditions.forEach(condition => {
    if (condition.operator === ConditionOperator.Contains && 
        typeof condition.value === 'string' && 
        condition.value.startsWith('%')) {
      hints.push({
        type: 'warning',
        category: 'performance',
        message: `Leading wildcard in filter on ${condition.attributeName}`,
        suggestion: 'Remove leading wildcard to allow index usage',
        impact: 'high'
      });
    }
  });

  // Check for too many OR conditions
  if (conditions.operator === LogicalOperator.Or && allConditions.length > 10) {
    hints.push({
      type: 'warning',
      category: 'performance',
      message: `Many OR conditions (${allConditions.length}) may impact performance`,
      suggestion: 'Consider using IN operator or splitting into multiple queries',
      impact: 'medium'
    });
  }

  // Check for too many link-entities
  const linkCount = countLinkEntities(linkEntities);
  if (linkCount > 5) {
    hints.push({
      type: 'warning',
      category: 'performance',
      message: `${linkCount} related entities (joins) detected`,
      suggestion: 'Consider reducing the number of joins or splitting into multiple queries',
      impact: 'high'
    });
  }

  // Check for selecting all columns
  if (selectedColumns.length === 0) {
    hints.push({
      type: 'info',
      category: 'optimization',
      message: 'Selecting all columns',
      suggestion: 'Select only the columns you need to reduce data transfer',
      impact: 'low'
    });
  } else if (selectedColumns.length > 20) {
    hints.push({
      type: 'info',
      category: 'optimization',
      message: `Selecting ${selectedColumns.length} columns`,
      suggestion: 'Consider reducing the number of selected columns',
      impact: 'low'
    });
  }

  // Check for deep nesting in link-entities
  const maxDepth = getMaxLinkDepth(linkEntities);
  if (maxDepth > 2) {
    hints.push({
      type: 'warning',
      category: 'performance',
      message: `Deep relationship nesting detected (${maxDepth} levels)`,
      suggestion: 'Deep nesting can significantly impact query performance',
      impact: 'medium'
    });
  }

  return hints;
}

/**
 * Check if query execution should be warned about
 */
export function shouldWarnBeforeExecution(
  entityName: string,
  conditions: IQueryGroup,
  linkEntities: any[] = [],
  topCount?: number
): { shouldWarn: boolean; reason?: string } {
  // Warn if no filters and no top count
  const allConditions = flattenConditions(conditions);
  if (allConditions.length === 0 && !topCount) {
    return {
      shouldWarn: true,
      reason: 'This query has no filters and no result limit. It may return a very large dataset and take a long time to execute.'
    };
  }

  // Warn if very large result set requested
  if (topCount && topCount > 10000) {
    return {
      shouldWarn: true,
      reason: `This query will attempt to retrieve ${topCount} records, which may take a long time and consume significant resources.`
    };
  }

  // Warn if many joins
  const linkCount = countLinkEntities(linkEntities);
  if (linkCount > 5) {
    return {
      shouldWarn: true,
      reason: `This query includes ${linkCount} related entities (joins), which may significantly impact performance.`
    };
  }

  return { shouldWarn: false };
}

/**
 * Get performance category based on estimated execution time
 */
export function getPerformanceCategory(estimatedMs: number): {
  category: 'excellent' | 'good' | 'fair' | 'poor' | 'critical';
  color: string;
  label: string;
} {
  if (estimatedMs < 500) {
    return { category: 'excellent', color: '#28a745', label: 'Excellent' };
  } else if (estimatedMs < 2000) {
    return { category: 'good', color: '#5cb85c', label: 'Good' };
  } else if (estimatedMs < 5000) {
    return { category: 'fair', color: '#f0ad4e', label: 'Fair' };
  } else if (estimatedMs < 10000) {
    return { category: 'poor', color: '#d9534f', label: 'Poor' };
  } else {
    return { category: 'critical', color: '#c9302c', label: 'Critical' };
  }
}

/**
 * Format execution time for display
 */
export function formatExecutionTime(ms: number): string {
  if (ms < 1000) {
    return `${Math.round(ms)}ms`;
  } else if (ms < 60000) {
    return `${(ms / 1000).toFixed(1)}s`;
  } else {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.round((ms % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  }
}

/**
 * Get optimization priority based on impact
 */
export function getOptimizationPriority(hints: IPerformanceHint[]): {
  critical: IPerformanceHint[];
  high: IPerformanceHint[];
  medium: IPerformanceHint[];
  low: IPerformanceHint[];
} {
  return {
    critical: hints.filter(h => h.type === 'error'),
    high: hints.filter(h => h.impact === 'high' && h.type !== 'error'),
    medium: hints.filter(h => h.impact === 'medium'),
    low: hints.filter(h => h.impact === 'low')
  };
}

// Helper functions

function flattenConditions(group: IQueryGroup): IQueryCondition[] {
  const conditions: IQueryCondition[] = [];
  
  conditions.push(...group.conditions);
  
  if (group.groups) {
    group.groups.forEach(nestedGroup => {
      conditions.push(...flattenConditions(nestedGroup));
    });
  }

  return conditions;
}

function countLinkEntities(linkEntities: any[]): number {
  let count = linkEntities.length;
  
  linkEntities.forEach(link => {
    if (link.linkEntities) {
      count += countLinkEntities(link.linkEntities);
    }
  });

  return count;
}

function getMaxLinkDepth(linkEntities: any[], currentDepth = 1): number {
  if (linkEntities.length === 0) return 0;

  let maxDepth = currentDepth;

  linkEntities.forEach(link => {
    if (link.linkEntities && link.linkEntities.length > 0) {
      const depth = getMaxLinkDepth(link.linkEntities, currentDepth + 1);
      maxDepth = Math.max(maxDepth, depth);
    }
  });

  return maxDepth;
}

// Made with Bob
