/**
 * Execution Plan Component
 * Visualizes query execution steps and performance breakdown
 */

import React from 'react';

export interface IExecutionStep {
  name: string;
  description: string;
  duration: number;
  recordsProcessed: number;
  isBottleneck?: boolean;
  details?: Record<string, any>;
}

export interface IExecutionPlanProps {
  steps: IExecutionStep[];
  totalDuration: number;
}

export const ExecutionPlan: React.FC<IExecutionPlanProps> = ({ steps, totalDuration }) => {
  const formatTime = (ms: number): string => {
    if (ms < 1) return `${(ms * 1000).toFixed(0)}μs`;
    if (ms < 1000) return `${ms.toFixed(2)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const getPercentage = (duration: number): number => {
    return (duration / totalDuration) * 100;
  };

  const getStepColor = (step: IExecutionStep): string => {
    if (step.isBottleneck) return '#d9534f';
    const percentage = getPercentage(step.duration);
    if (percentage > 40) return '#f0ad4e';
    if (percentage > 20) return '#5cb85c';
    return '#5bc0de';
  };

  const maxDuration = Math.max(...steps.map(s => s.duration));

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>Query Execution Plan</h3>
        <div style={styles.totalTime}>
          Total: <strong>{formatTime(totalDuration)}</strong>
        </div>
      </div>

      <div style={styles.timeline}>
        {steps.map((step, index) => {
          const percentage = getPercentage(step.duration);
          const barWidth = (step.duration / maxDuration) * 100;
          const color = getStepColor(step);

          return (
            <div key={index} style={styles.step}>
              <div style={styles.stepHeader}>
                <div style={styles.stepInfo}>
                  <span style={styles.stepNumber}>{index + 1}</span>
                  <span style={styles.stepName}>{step.name}</span>
                  {step.isBottleneck && (
                    <span style={styles.bottleneckBadge}>BOTTLENECK</span>
                  )}
                </div>
                <div style={styles.stepMetrics}>
                  <span style={styles.stepDuration}>{formatTime(step.duration)}</span>
                  <span style={styles.stepPercentage}>({percentage.toFixed(1)}%)</span>
                </div>
              </div>

              <div style={styles.stepDescription}>{step.description}</div>

              <div style={styles.progressBarContainer}>
                <div
                  style={{
                    ...styles.progressBar,
                    width: `${barWidth}%`,
                    backgroundColor: color
                  }}
                />
              </div>

              <div style={styles.stepDetails}>
                <span style={styles.detailItem}>
                  Records: <strong>{step.recordsProcessed.toLocaleString()}</strong>
                </span>
                {step.details && Object.entries(step.details).map(([key, value]) => (
                  <span key={key} style={styles.detailItem}>
                    {key}: <strong>{String(value)}</strong>
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div style={styles.summary}>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Total Steps:</span>
          <span style={styles.summaryValue}>{steps.length}</span>
        </div>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Total Records:</span>
          <span style={styles.summaryValue}>
            {steps.reduce((sum, s) => sum + s.recordsProcessed, 0).toLocaleString()}
          </span>
        </div>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Bottlenecks:</span>
          <span style={styles.summaryValue}>
            {steps.filter(s => s.isBottleneck).length}
          </span>
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '20px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    fontFamily: 'Arial, sans-serif'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    paddingBottom: '15px',
    borderBottom: '2px solid #e9ecef'
  },
  title: {
    margin: 0,
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#333'
  },
  totalTime: {
    fontSize: '16px',
    color: '#6c757d'
  },
  timeline: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  step: {
    padding: '15px',
    backgroundColor: '#f8f9fa',
    borderRadius: '6px',
    border: '1px solid #dee2e6'
  },
  stepHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px'
  },
  stepInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  stepNumber: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '24px',
    height: '24px',
    backgroundColor: '#007bff',
    color: 'white',
    borderRadius: '50%',
    fontSize: '12px',
    fontWeight: 'bold'
  },
  stepName: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#333'
  },
  bottleneckBadge: {
    padding: '2px 8px',
    backgroundColor: '#d9534f',
    color: 'white',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: 'bold'
  },
  stepMetrics: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  stepDuration: {
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#333'
  },
  stepPercentage: {
    fontSize: '14px',
    color: '#6c757d'
  },
  stepDescription: {
    fontSize: '14px',
    color: '#6c757d',
    marginBottom: '10px'
  },
  progressBarContainer: {
    width: '100%',
    height: '8px',
    backgroundColor: '#e9ecef',
    borderRadius: '4px',
    overflow: 'hidden',
    marginBottom: '10px'
  },
  progressBar: {
    height: '100%',
    transition: 'width 0.3s ease'
  },
  stepDetails: {
    display: 'flex',
    gap: '15px',
    flexWrap: 'wrap',
    fontSize: '13px',
    color: '#6c757d'
  },
  detailItem: {
    display: 'flex',
    gap: '5px'
  },
  summary: {
    display: 'flex',
    justifyContent: 'space-around',
    marginTop: '20px',
    paddingTop: '20px',
    borderTop: '2px solid #e9ecef'
  },
  summaryItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '5px'
  },
  summaryLabel: {
    fontSize: '12px',
    color: '#6c757d',
    textTransform: 'uppercase',
    fontWeight: '600'
  },
  summaryValue: {
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#333'
  }
};

/**
 * Generate execution plan from query analysis
 */
export function generateExecutionPlan(
  entityName: string,
  hasFilters: boolean,
  filterCount: number,
  linkEntityCount: number,
  aggregateCount: number,
  recordCount: number,
  totalDuration: number
): IExecutionStep[] {
  const steps: IExecutionStep[] = [];

  // Step 1: Parse Query
  steps.push({
    name: 'Parse Query',
    description: 'Parse and validate FetchXML query',
    duration: totalDuration * 0.02,
    recordsProcessed: 0,
    details: { entity: entityName }
  });

  // Step 2: Security Check
  steps.push({
    name: 'Security Check',
    description: 'Verify user permissions and apply security filters',
    duration: totalDuration * 0.05,
    recordsProcessed: 0
  });

  // Step 3: Query Optimization
  steps.push({
    name: 'Query Optimization',
    description: 'Optimize query execution plan',
    duration: totalDuration * 0.03,
    recordsProcessed: 0,
    details: { filters: filterCount, joins: linkEntityCount }
  });

  // Step 4: Data Retrieval
  const retrievalPercentage = hasFilters ? 0.4 : 0.6;
  const isRetrievalBottleneck = retrievalPercentage > 0.4 || !hasFilters;
  steps.push({
    name: 'Data Retrieval',
    description: hasFilters 
      ? 'Retrieve records matching filter criteria'
      : 'Retrieve all records (no filters)',
    duration: totalDuration * retrievalPercentage,
    recordsProcessed: recordCount,
    isBottleneck: isRetrievalBottleneck,
    details: { hasIndex: hasFilters }
  });

  // Step 5: Join Processing (if applicable)
  if (linkEntityCount > 0) {
    const joinPercentage = linkEntityCount * 0.1;
    const isJoinBottleneck = linkEntityCount > 3;
    steps.push({
      name: 'Join Processing',
      description: `Process ${linkEntityCount} related entity join(s)`,
      duration: totalDuration * joinPercentage,
      recordsProcessed: recordCount,
      isBottleneck: isJoinBottleneck,
      details: { joinCount: linkEntityCount }
    });
  }

  // Step 6: Aggregation (if applicable)
  if (aggregateCount > 0) {
    steps.push({
      name: 'Aggregation',
      description: `Calculate ${aggregateCount} aggregate(s)`,
      duration: totalDuration * 0.15,
      recordsProcessed: recordCount,
      details: { aggregateCount }
    });
  }

  // Step 7: Result Formatting
  steps.push({
    name: 'Result Formatting',
    description: 'Format and serialize results',
    duration: totalDuration * 0.1,
    recordsProcessed: recordCount
  });

  // Step 8: Data Transfer
  const transferPercentage = recordCount > 5000 ? 0.15 : 0.05;
  steps.push({
    name: 'Data Transfer',
    description: 'Transfer data to client',
    duration: totalDuration * transferPercentage,
    recordsProcessed: recordCount,
    isBottleneck: recordCount > 10000,
    details: { recordCount }
  });

  // Normalize durations to match total
  const currentTotal = steps.reduce((sum, s) => sum + s.duration, 0);
  const factor = totalDuration / currentTotal;
  steps.forEach(step => {
    step.duration *= factor;
  });

  return steps;
}

// Made with Bob
