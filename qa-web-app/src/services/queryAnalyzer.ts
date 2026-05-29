/**
 * Query Analyzer Service
 * Analyzes query complexity and provides optimization suggestions
 */

import { IQueryGroup, IQueryCondition, LogicalOperator, ConditionOperator } from '../types';

export interface IQueryMetrics {
  complexityScore: number; // 0-100
  estimatedExecutionTime: number; // milliseconds
  recordCountEstimate: number;
  issues: IPerformanceIssue[];
  suggestions: IOptimizationSuggestion[];
}

export interface IPerformanceIssue {
  severity: 'low' | 'medium' | 'high' | 'critical';
  type: string;
  message: string;
  attribute?: string;
  impact: string;
}

export interface IOptimizationSuggestion {
  type: string;
  message: string;
  benefit: string;
  implementation?: string;
}

export interface IQueryAnalysis {
  metrics: IQueryMetrics;
  warnings: string[];
  recommendations: string[];
}

class QueryAnalyzer {
  /**
   * Analyze a query and return performance metrics
   */
  analyzeQuery(
    entityName: string,
    conditions: IQueryGroup,
    linkEntities: any[] = [],
    selectedAttributes: string[] = [],
    aggregates: any[] = [],
    topCount?: number
  ): IQueryAnalysis {
    const issues: IPerformanceIssue[] = [];
    const suggestions: IOptimizationSuggestion[] = [];
    let complexityScore = 0;

    // Analyze conditions
    const conditionAnalysis = this.analyzeConditions(conditions);
    complexityScore += conditionAnalysis.complexity;
    issues.push(...conditionAnalysis.issues);
    suggestions.push(...conditionAnalysis.suggestions);

    // Analyze link entities
    const linkAnalysis = this.analyzeLinkEntities(linkEntities);
    complexityScore += linkAnalysis.complexity;
    issues.push(...linkAnalysis.issues);
    suggestions.push(...linkAnalysis.suggestions);

    // Analyze selected attributes
    const attributeAnalysis = this.analyzeAttributes(selectedAttributes);
    complexityScore += attributeAnalysis.complexity;
    suggestions.push(...attributeAnalysis.suggestions);

    // Analyze aggregates
    const aggregateAnalysis = this.analyzeAggregates(aggregates);
    complexityScore += aggregateAnalysis.complexity;
    issues.push(...aggregateAnalysis.issues);

    // Check for missing top count
    if (!topCount && !aggregates.length) {
      issues.push({
        severity: 'medium',
        type: 'missing_limit',
        message: 'No result limit specified',
        impact: 'May return large result sets causing performance issues'
      });
      suggestions.push({
        type: 'add_limit',
        message: 'Add a TOP clause to limit results',
        benefit: 'Reduces data transfer and improves response time',
        implementation: 'Set top count to 5000 or less'
      });
      complexityScore += 10;
    }

    // Check for no filters on potentially large entity
    if (this.isLargeEntity(entityName) && this.hasNoFilters(conditions)) {
      issues.push({
        severity: 'high',
        type: 'no_filters',
        message: `No filters on large entity: ${entityName}`,
        impact: 'Will scan entire table causing severe performance degradation'
      });
      suggestions.push({
        type: 'add_filters',
        message: 'Add filters to reduce result set',
        benefit: 'Dramatically improves query performance',
        implementation: 'Filter by date range, status, or other indexed fields'
      });
      complexityScore += 30;
    }

    // Normalize complexity score to 0-100
    complexityScore = Math.min(100, complexityScore);

    // Estimate execution time based on complexity
    const estimatedExecutionTime = this.estimateExecutionTime(
      complexityScore,
      linkEntities.length,
      aggregates.length
    );

    // Estimate record count
    const recordCountEstimate = this.estimateRecordCount(
      entityName,
      conditions,
      topCount
    );

    const metrics: IQueryMetrics = {
      complexityScore,
      estimatedExecutionTime,
      recordCountEstimate,
      issues,
      suggestions
    };

    return {
      metrics,
      warnings: issues.filter(i => i.severity === 'high' || i.severity === 'critical').map(i => i.message),
      recommendations: suggestions.map(s => s.message)
    };
  }

  /**
   * Analyze query conditions
   */
  private analyzeConditions(group: IQueryGroup): {
    complexity: number;
    issues: IPerformanceIssue[];
    suggestions: IOptimizationSuggestion[];
  } {
    let complexity = 0;
    const issues: IPerformanceIssue[] = [];
    const suggestions: IOptimizationSuggestion[] = [];

    const allConditions = this.flattenConditions(group);
    complexity += allConditions.length * 2;

    // Check for wildcard at start
    allConditions.forEach(condition => {
      if ((condition.operator === ConditionOperator.Contains || condition.operator === ConditionOperator.BeginsWith)
          && condition.value?.toString().startsWith('%')) {
        issues.push({
          severity: 'high',
          type: 'leading_wildcard',
          message: `Leading wildcard on ${condition.attributeName}`,
          attribute: condition.attributeName,
          impact: 'Cannot use indexes, requires full table scan'
        });
        suggestions.push({
          type: 'remove_leading_wildcard',
          message: `Remove leading wildcard from ${condition.attributeName}`,
          benefit: 'Allows index usage for faster searches',
          implementation: 'Use "value%" instead of "%value%"'
        });
        complexity += 15;
      }

      // Check for OR conditions
      if (group.operator === LogicalOperator.Or && allConditions.length > 5) {
        issues.push({
          severity: 'medium',
          type: 'many_or_conditions',
          message: 'Many OR conditions can be slow',
          impact: 'May prevent index usage'
        });
        complexity += 10;
      }
    });

    return { complexity, issues, suggestions };
  }

  /**
   * Analyze link entities
   */
  private analyzeLinkEntities(linkEntities: any[]): {
    complexity: number;
    issues: IPerformanceIssue[];
    suggestions: IOptimizationSuggestion[];
  } {
    let complexity = 0;
    const issues: IPerformanceIssue[] = [];
    const suggestions: IOptimizationSuggestion[] = [];

    const totalLinks = this.countLinkEntities(linkEntities);
    complexity += totalLinks * 15;

    if (totalLinks > 5) {
      issues.push({
        severity: 'high',
        type: 'too_many_joins',
        message: `${totalLinks} link-entities detected`,
        impact: 'Multiple joins significantly increase query complexity'
      });
      suggestions.push({
        type: 'reduce_joins',
        message: 'Consider reducing number of related entities',
        benefit: 'Improves query performance',
        implementation: 'Split into multiple queries or denormalize data'
      });
    }

    // Check nesting depth
    const maxDepth = this.getMaxLinkDepth(linkEntities);
    if (maxDepth > 2) {
      issues.push({
        severity: 'medium',
        type: 'deep_nesting',
        message: `Link-entity nesting depth: ${maxDepth}`,
        impact: 'Deep nesting increases query complexity'
      });
      complexity += maxDepth * 5;
    }

    return { complexity, issues, suggestions };
  }

  /**
   * Analyze selected attributes
   */
  private analyzeAttributes(attributes: string[]): {
    complexity: number;
    suggestions: IOptimizationSuggestion[];
  } {
    let complexity = 0;
    const suggestions: IOptimizationSuggestion[] = [];

    if (attributes.length === 0) {
      // Selecting all attributes
      suggestions.push({
        type: 'select_specific_columns',
        message: 'Select only needed columns instead of all',
        benefit: 'Reduces data transfer and improves performance',
        implementation: 'Specify only required attributes'
      });
      complexity += 10;
    } else if (attributes.length > 20) {
      suggestions.push({
        type: 'reduce_columns',
        message: `Selecting ${attributes.length} columns`,
        benefit: 'Fewer columns means less data transfer',
        implementation: 'Remove unnecessary columns'
      });
      complexity += 5;
    }

    return { complexity, suggestions };
  }

  /**
   * Analyze aggregates
   */
  private analyzeAggregates(aggregates: any[]): {
    complexity: number;
    issues: IPerformanceIssue[];
  } {
    let complexity = 0;
    const issues: IPerformanceIssue[] = [];

    if (aggregates.length > 0) {
      complexity += aggregates.length * 10;

      if (aggregates.length > 5) {
        issues.push({
          severity: 'medium',
          type: 'many_aggregates',
          message: `${aggregates.length} aggregates in query`,
          impact: 'Multiple aggregates increase processing time'
        });
      }
    }

    return { complexity, issues };
  }

  /**
   * Estimate execution time based on complexity
   */
  private estimateExecutionTime(
    complexity: number,
    linkCount: number,
    aggregateCount: number
  ): number {
    // Base time: 100ms
    let time = 100;

    // Add time based on complexity
    time += complexity * 10;

    // Add time for joins
    time += linkCount * 200;

    // Add time for aggregates
    time += aggregateCount * 150;

    return Math.round(time);
  }

  /**
   * Estimate record count
   */
  private estimateRecordCount(
    entityName: string,
    conditions: IQueryGroup,
    topCount?: number
  ): number {
    // This is a rough estimate - in production would use actual statistics
    const baseCount = this.getEntityBaseCount(entityName);
    const filterReduction = this.estimateFilterReduction(conditions);
    
    const estimated = Math.round(baseCount * filterReduction);
    
    return topCount ? Math.min(estimated, topCount) : estimated;
  }

  /**
   * Get base record count for entity (rough estimates)
   */
  private getEntityBaseCount(entityName: string): number {
    // These are example estimates - would be replaced with actual statistics
    const estimates: Record<string, number> = {
      'brcicls_appointment': 50000,
      'brcicls_workorder': 100000,
      'brcicls_client': 10000,
      'brcicls_pro': 5000,
      'brcicls_payment': 75000
    };

    return estimates[entityName] || 10000;
  }

  /**
   * Estimate filter reduction factor
   */
  private estimateFilterReduction(group: IQueryGroup): number {
    const conditions = this.flattenConditions(group);
    
    if (conditions.length === 0) return 1.0; // No filters = all records
    
    // Each filter reduces by roughly 50% (very rough estimate)
    return Math.pow(0.5, Math.min(conditions.length, 5));
  }

  /**
   * Check if entity is considered large
   */
  private isLargeEntity(entityName: string): boolean {
    const largeEntities = [
      'brcicls_appointment',
      'brcicls_workorder',
      'brcicls_payment'
    ];
    return largeEntities.includes(entityName);
  }

  /**
   * Check if query has no filters
   */
  private hasNoFilters(group: IQueryGroup): boolean {
    return this.flattenConditions(group).length === 0;
  }

  /**
   * Flatten nested condition groups
   */
  private flattenConditions(group: IQueryGroup): IQueryCondition[] {
    const conditions: IQueryCondition[] = [];
    
    // Add direct conditions
    conditions.push(...group.conditions);
    
    // Recursively add conditions from nested groups
    if (group.groups) {
      group.groups.forEach(nestedGroup => {
        conditions.push(...this.flattenConditions(nestedGroup));
      });
    }

    return conditions;
  }

  /**
   * Count total link entities including nested
   */
  private countLinkEntities(linkEntities: any[]): number {
    let count = linkEntities.length;
    
    linkEntities.forEach(link => {
      if (link.linkEntities) {
        count += this.countLinkEntities(link.linkEntities);
      }
    });

    return count;
  }

  /**
   * Get maximum link entity nesting depth
   */
  private getMaxLinkDepth(linkEntities: any[], currentDepth = 1): number {
    if (linkEntities.length === 0) return 0;

    let maxDepth = currentDepth;

    linkEntities.forEach(link => {
      if (link.linkEntities && link.linkEntities.length > 0) {
        const depth = this.getMaxLinkDepth(link.linkEntities, currentDepth + 1);
        maxDepth = Math.max(maxDepth, depth);
      }
    });

    return maxDepth;
  }

  /**
   * Calculate query score (0-100, higher is better)
   */
  calculateQueryScore(analysis: IQueryAnalysis): number {
    const { complexityScore, issues } = analysis.metrics;

    // Start with 100 and deduct points
    let score = 100;

    // Deduct based on complexity (inverse)
    score -= complexityScore * 0.3;

    // Deduct based on issues
    issues.forEach(issue => {
      switch (issue.severity) {
        case 'critical':
          score -= 20;
          break;
        case 'high':
          score -= 10;
          break;
        case 'medium':
          score -= 5;
          break;
        case 'low':
          score -= 2;
          break;
      }
    });

    return Math.max(0, Math.round(score));
  }
}

export const queryAnalyzer = new QueryAnalyzer();

// Made with Bob
