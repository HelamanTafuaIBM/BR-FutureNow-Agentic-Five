/**
 * Query Analyzer Tests
 */

import { queryAnalyzer } from './queryAnalyzer';
import { IQueryGroup, LogicalOperator, ConditionOperator } from '../types';

describe('QueryAnalyzer', () => {
  const createEmptyGroup = (): IQueryGroup => ({
    id: 'group1',
    operator: LogicalOperator.And,
    conditions: [],
    groups: []
  });

  const createSimpleCondition = (attributeName: string, operator: ConditionOperator = ConditionOperator.Equal) => ({
    id: 'cond1',
    entityName: 'brcicls_appointment',
    attributeName,
    operator,
    value: 'test'
  });

  describe('analyzeQuery', () => {
    it('should analyze a simple query', () => {
      const conditions: IQueryGroup = {
        ...createEmptyGroup(),
        conditions: [createSimpleCondition('brcicls_status')]
      };

      const analysis = queryAnalyzer.analyzeQuery(
        'brcicls_appointment',
        conditions,
        [],
        ['brcicls_appointmentdate'],
        [],
        100
      );

      expect(analysis.metrics).toBeDefined();
      expect(analysis.metrics.complexityScore).toBeGreaterThanOrEqual(0);
      expect(analysis.metrics.complexityScore).toBeLessThanOrEqual(100);
      expect(analysis.metrics.estimatedExecutionTime).toBeGreaterThan(0);
    });

    it('should detect missing top count', () => {
      const conditions = createEmptyGroup();

      const analysis = queryAnalyzer.analyzeQuery(
        'brcicls_appointment',
        conditions,
        [],
        ['brcicls_appointmentdate']
      );

      const hasTopIssue = analysis.metrics.issues.some(
        issue => issue.type === 'missing_limit'
      );
      expect(hasTopIssue).toBe(true);
    });

    it('should detect no filters on large entity', () => {
      const conditions = createEmptyGroup();

      const analysis = queryAnalyzer.analyzeQuery(
        'brcicls_appointment',
        conditions,
        [],
        ['brcicls_appointmentdate']
      );

      const hasNoFilterIssue = analysis.metrics.issues.some(
        issue => issue.type === 'no_filters'
      );
      expect(hasNoFilterIssue).toBe(true);
      expect(analysis.warnings.length).toBeGreaterThan(0);
    });

    it('should detect leading wildcards', () => {
      const conditions: IQueryGroup = {
        ...createEmptyGroup(),
        conditions: [{
          id: 'cond1',
          entityName: 'brcicls_appointment',
          attributeName: 'brcicls_notes',
          operator: ConditionOperator.Contains,
          value: '%test'
        }]
      };

      const analysis = queryAnalyzer.analyzeQuery(
        'brcicls_appointment',
        conditions,
        [],
        ['brcicls_appointmentdate']
      );

      const hasWildcardIssue = analysis.metrics.issues.some(
        issue => issue.type === 'leading_wildcard'
      );
      expect(hasWildcardIssue).toBe(true);
    });

    it('should detect too many link entities', () => {
      const linkEntities = Array(6).fill({
        name: 'brcicls_client',
        from: 'brcicls_clientid',
        to: 'brcicls_clientid',
        linkType: 'inner',
        alias: 'client'
      });

      const conditions = createEmptyGroup();

      const analysis = queryAnalyzer.analyzeQuery(
        'brcicls_appointment',
        conditions,
        linkEntities,
        ['brcicls_appointmentdate']
      );

      const hasTooManyJoins = analysis.metrics.issues.some(
        issue => issue.type === 'too_many_joins'
      );
      expect(hasTooManyJoins).toBe(true);
    });

    it('should suggest selecting specific columns', () => {
      const conditions: IQueryGroup = {
        ...createEmptyGroup(),
        conditions: [createSimpleCondition('brcicls_status')]
      };

      const analysis = queryAnalyzer.analyzeQuery(
        'brcicls_appointment',
        conditions,
        [],
        [], // No columns selected
        [],
        100
      );

      const hasColumnSuggestion = analysis.metrics.suggestions.some(
        suggestion => suggestion.type === 'select_specific_columns'
      );
      expect(hasColumnSuggestion).toBe(true);
    });

    it('should handle nested condition groups', () => {
      const conditions: IQueryGroup = {
        id: 'group1',
        operator: LogicalOperator.And,
        conditions: [createSimpleCondition('brcicls_status')],
        groups: [{
          id: 'group2',
          operator: LogicalOperator.Or,
          conditions: [
            createSimpleCondition('brcicls_priority'),
            createSimpleCondition('brcicls_category')
          ],
          groups: []
        }]
      };

      const analysis = queryAnalyzer.analyzeQuery(
        'brcicls_appointment',
        conditions,
        [],
        ['brcicls_appointmentdate'],
        [],
        100
      );

      expect(analysis.metrics.complexityScore).toBeGreaterThan(0);
    });

    it('should calculate query score', () => {
      const conditions: IQueryGroup = {
        ...createEmptyGroup(),
        conditions: [createSimpleCondition('brcicls_status')]
      };

      const analysis = queryAnalyzer.analyzeQuery(
        'brcicls_appointment',
        conditions,
        [],
        ['brcicls_appointmentdate'],
        [],
        100
      );

      const score = queryAnalyzer.calculateQueryScore(analysis);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('should estimate execution time based on complexity', () => {
      const simpleConditions: IQueryGroup = {
        ...createEmptyGroup(),
        conditions: [createSimpleCondition('brcicls_status')]
      };

      const complexConditions: IQueryGroup = {
        ...createEmptyGroup(),
        conditions: Array(10).fill(null).map((_, i) => 
          createSimpleCondition(`field${i}`)
        )
      };

      const simpleAnalysis = queryAnalyzer.analyzeQuery(
        'brcicls_appointment',
        simpleConditions,
        [],
        ['brcicls_appointmentdate'],
        [],
        100
      );

      const complexAnalysis = queryAnalyzer.analyzeQuery(
        'brcicls_appointment',
        complexConditions,
        [],
        ['brcicls_appointmentdate'],
        [],
        100
      );

      expect(complexAnalysis.metrics.estimatedExecutionTime)
        .toBeGreaterThan(simpleAnalysis.metrics.estimatedExecutionTime);
    });

    it('should handle aggregates', () => {
      const conditions = createEmptyGroup();
      const aggregates = [
        { attribute: 'brcicls_amount', aggregate: 'sum' },
        { attribute: 'brcicls_appointmentid', aggregate: 'count' }
      ];

      const analysis = queryAnalyzer.analyzeQuery(
        'brcicls_appointment',
        conditions,
        [],
        ['brcicls_appointmentdate'],
        aggregates
      );

      expect(analysis.metrics.complexityScore).toBeGreaterThan(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty query', () => {
      const conditions = createEmptyGroup();

      const analysis = queryAnalyzer.analyzeQuery(
        'brcicls_appointment',
        conditions,
        [],
        [],
        [],
        undefined
      );

      expect(analysis.metrics).toBeDefined();
      expect(analysis.metrics.issues.length).toBeGreaterThan(0);
    });

    it('should handle very large top count', () => {
      const conditions: IQueryGroup = {
        ...createEmptyGroup(),
        conditions: [createSimpleCondition('brcicls_status')]
      };

      const analysis = queryAnalyzer.analyzeQuery(
        'brcicls_appointment',
        conditions,
        [],
        ['brcicls_appointmentdate'],
        [],
        50000
      );

      expect(analysis.metrics.recordCountEstimate).toBeLessThanOrEqual(50000);
    });

    it('should handle deeply nested link entities', () => {
      const deepLinkEntity = {
        name: 'level1',
        from: 'id',
        to: 'id',
        linkType: 'inner' as const,
        alias: 'l1',
        linkEntities: [{
          name: 'level2',
          from: 'id',
          to: 'id',
          linkType: 'inner' as const,
          alias: 'l2',
          linkEntities: [{
            name: 'level3',
            from: 'id',
            to: 'id',
            linkType: 'inner' as const,
            alias: 'l3'
          }]
        }]
      };

      const conditions = createEmptyGroup();

      const analysis = queryAnalyzer.analyzeQuery(
        'brcicls_appointment',
        conditions,
        [deepLinkEntity],
        ['brcicls_appointmentdate']
      );

      const hasDeepNesting = analysis.metrics.issues.some(
        issue => issue.type === 'deep_nesting'
      );
      expect(hasDeepNesting).toBe(true);
    });
  });
});

// Made with Bob
