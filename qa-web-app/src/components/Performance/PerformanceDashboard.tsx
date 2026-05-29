/**
 * Performance Dashboard Component
 * Displays query performance metrics and trends
 */

import React, { useEffect, useState } from 'react';
import { performanceMonitor, IPerformanceMetrics, IPerformanceAlert } from '../../services/performanceMonitor';
import { queryCacheService, ICacheStats } from '../../services/queryCacheService';
import { indexRecommendationService, IIndexRecommendation } from '../../services/indexRecommendationService';

interface IPerformanceDashboardProps {
  refreshInterval?: number; // milliseconds
}

export const PerformanceDashboard: React.FC<IPerformanceDashboardProps> = ({
  refreshInterval = 5000
}) => {
  const [metrics, setMetrics] = useState<IPerformanceMetrics | null>(null);
  const [cacheStats, setCacheStats] = useState<ICacheStats | null>(null);
  const [alerts, setAlerts] = useState<IPerformanceAlert[]>([]);
  const [recommendations, setRecommendations] = useState<IIndexRecommendation[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'cache' | 'alerts' | 'recommendations'>('overview');

  useEffect(() => {
    const updateData = () => {
      setMetrics(performanceMonitor.getMetrics());
      setCacheStats(queryCacheService.getStats());
      setAlerts(performanceMonitor.getAlerts(10));
      setRecommendations(indexRecommendationService.getRecommendations(3));
    };

    updateData();
    const interval = setInterval(updateData, refreshInterval);

    return () => clearInterval(interval);
  }, [refreshInterval]);

  const formatTime = (ms: number): string => {
    if (ms < 1000) return `${Math.round(ms)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)}MB`;
  };

  const formatPercentage = (value: number): string => {
    return `${(value * 100).toFixed(1)}%`;
  };

  const getPerformanceColor = (avgTime: number): string => {
    if (avgTime < 500) return '#28a745';
    if (avgTime < 2000) return '#5cb85c';
    if (avgTime < 5000) return '#f0ad4e';
    return '#d9534f';
  };

  const getSeverityColor = (severity: 'warning' | 'error'): string => {
    return severity === 'error' ? '#d9534f' : '#f0ad4e';
  };

  const getImpactColor = (impact: 'high' | 'medium' | 'low'): string => {
    if (impact === 'high') return '#d9534f';
    if (impact === 'medium') return '#f0ad4e';
    return '#5cb85c';
  };

  if (!metrics) {
    return <div style={styles.loading}>Loading performance data...</div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Performance Dashboard</h2>
        <div style={styles.tabs}>
          <button
            style={{ ...styles.tab, ...(activeTab === 'overview' ? styles.activeTab : {}) }}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            style={{ ...styles.tab, ...(activeTab === 'cache' ? styles.activeTab : {}) }}
            onClick={() => setActiveTab('cache')}
          >
            Cache
          </button>
          <button
            style={{ ...styles.tab, ...(activeTab === 'alerts' ? styles.activeTab : {}) }}
            onClick={() => setActiveTab('alerts')}
          >
            Alerts {alerts.length > 0 && `(${alerts.length})`}
          </button>
          <button
            style={{ ...styles.tab, ...(activeTab === 'recommendations' ? styles.activeTab : {}) }}
            onClick={() => setActiveTab('recommendations')}
          >
            Recommendations
          </button>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div style={styles.content}>
          <div style={styles.metricsGrid}>
            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Total Queries</div>
              <div style={styles.metricValue}>{metrics.totalQueries}</div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Success Rate</div>
              <div style={styles.metricValue}>
                {formatPercentage(metrics.successfulQueries / metrics.totalQueries || 0)}
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Avg Execution Time</div>
              <div 
                style={{
                  ...styles.metricValue,
                  color: getPerformanceColor(metrics.averageExecutionTime)
                }}
              >
                {formatTime(metrics.averageExecutionTime)}
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Cache Hit Rate</div>
              <div style={styles.metricValue}>
                {formatPercentage(metrics.cacheHitRate)}
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Records Retrieved</div>
              <div style={styles.metricValue}>
                {metrics.totalRecordsRetrieved.toLocaleString()}
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Data Transferred</div>
              <div style={styles.metricValue}>
                {formatBytes(metrics.totalDataTransferred)}
              </div>
            </div>
          </div>

          {metrics.slowestQuery && (
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>Slowest Query</h3>
              <div style={styles.queryCard}>
                <div style={styles.queryInfo}>
                  <span style={styles.queryLabel}>Entity:</span>
                  <span>{metrics.slowestQuery.entityName}</span>
                </div>
                <div style={styles.queryInfo}>
                  <span style={styles.queryLabel}>Duration:</span>
                  <span style={{ color: '#d9534f' }}>
                    {formatTime(metrics.slowestQuery.duration || 0)}
                  </span>
                </div>
                <div style={styles.queryInfo}>
                  <span style={styles.queryLabel}>Records:</span>
                  <span>{metrics.slowestQuery.recordCount?.toLocaleString() || 'N/A'}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'cache' && cacheStats && (
        <div style={styles.content}>
          <div style={styles.metricsGrid}>
            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Cache Entries</div>
              <div style={styles.metricValue}>{cacheStats.totalEntries}</div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Cache Size</div>
              <div style={styles.metricValue}>{formatBytes(cacheStats.totalSize)}</div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Hit Rate</div>
              <div style={styles.metricValue}>{formatPercentage(cacheStats.hitRate)}</div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Total Hits</div>
              <div style={styles.metricValue}>{cacheStats.totalHits}</div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Total Misses</div>
              <div style={styles.metricValue}>{cacheStats.totalMisses}</div>
            </div>
          </div>

          <div style={styles.section}>
            <button
              style={styles.button}
              onClick={() => {
                queryCacheService.clear();
                setCacheStats(queryCacheService.getStats());
              }}
            >
              Clear Cache
            </button>
          </div>
        </div>
      )}

      {activeTab === 'alerts' && (
        <div style={styles.content}>
          {alerts.length === 0 ? (
            <div style={styles.emptyState}>No alerts</div>
          ) : (
            <div style={styles.alertsList}>
              {alerts.map((alert, index) => (
                <div key={index} style={styles.alertCard}>
                  <div style={styles.alertHeader}>
                    <span
                      style={{
                        ...styles.alertSeverity,
                        backgroundColor: getSeverityColor(alert.severity)
                      }}
                    >
                      {alert.severity.toUpperCase()}
                    </span>
                    <span style={styles.alertType}>{alert.type.replace(/_/g, ' ')}</span>
                    <span style={styles.alertTime}>
                      {new Date(alert.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <div style={styles.alertMessage}>{alert.message}</div>
                </div>
              ))}
            </div>
          )}

          {alerts.length > 0 && (
            <div style={styles.section}>
              <button
                style={styles.button}
                onClick={() => {
                  performanceMonitor.clearAlerts();
                  setAlerts([]);
                }}
              >
                Clear Alerts
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'recommendations' && (
        <div style={styles.content}>
          {recommendations.length === 0 ? (
            <div style={styles.emptyState}>No recommendations available</div>
          ) : (
            <div style={styles.recommendationsList}>
              {recommendations.map((rec, index) => (
                <div key={index} style={styles.recommendationCard}>
                  <div style={styles.recommendationHeader}>
                    <span style={styles.recommendationEntity}>
                      {rec.entityName}.{rec.attributeName}
                    </span>
                    <span
                      style={{
                        ...styles.recommendationImpact,
                        color: getImpactColor(rec.impact)
                      }}
                    >
                      {rec.impact.toUpperCase()} IMPACT
                    </span>
                  </div>
                  <div style={styles.recommendationReason}>{rec.reason}</div>
                  <div style={styles.recommendationBenefit}>
                    <strong>Benefit:</strong> {rec.estimatedImprovement}
                  </div>
                  <div style={styles.recommendationFrequency}>
                    Used {rec.frequency} times
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '20px',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
    fontFamily: 'Arial, sans-serif'
  },
  header: {
    marginBottom: '20px'
  },
  title: {
    margin: '0 0 15px 0',
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#333'
  },
  tabs: {
    display: 'flex',
    gap: '10px',
    borderBottom: '2px solid #dee2e6'
  },
  tab: {
    padding: '10px 20px',
    border: 'none',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    color: '#6c757d',
    borderBottom: '2px solid transparent',
    marginBottom: '-2px',
    transition: 'all 0.2s'
  },
  activeTab: {
    color: '#007bff',
    borderBottomColor: '#007bff'
  },
  content: {
    marginTop: '20px'
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '15px',
    marginBottom: '20px'
  },
  metricCard: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
  },
  metricLabel: {
    fontSize: '12px',
    color: '#6c757d',
    marginBottom: '8px',
    textTransform: 'uppercase',
    fontWeight: '600'
  },
  metricValue: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#333'
  },
  section: {
    marginTop: '20px'
  },
  sectionTitle: {
    fontSize: '18px',
    fontWeight: 'bold',
    marginBottom: '10px',
    color: '#333'
  },
  queryCard: {
    backgroundColor: 'white',
    padding: '15px',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
  },
  queryInfo: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    borderBottom: '1px solid #f0f0f0'
  },
  queryLabel: {
    fontWeight: '600',
    color: '#6c757d'
  },
  alertsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  alertCard: {
    backgroundColor: 'white',
    padding: '15px',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
  },
  alertHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '8px'
  },
  alertSeverity: {
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: 'bold',
    color: 'white'
  },
  alertType: {
    fontSize: '12px',
    color: '#6c757d',
    textTransform: 'uppercase'
  },
  alertTime: {
    fontSize: '12px',
    color: '#6c757d',
    marginLeft: 'auto'
  },
  alertMessage: {
    fontSize: '14px',
    color: '#333'
  },
  recommendationsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px'
  },
  recommendationCard: {
    backgroundColor: 'white',
    padding: '15px',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
  },
  recommendationHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px'
  },
  recommendationEntity: {
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#333',
    fontFamily: 'monospace'
  },
  recommendationImpact: {
    fontSize: '12px',
    fontWeight: 'bold'
  },
  recommendationReason: {
    fontSize: '14px',
    color: '#6c757d',
    marginBottom: '8px'
  },
  recommendationBenefit: {
    fontSize: '14px',
    color: '#333',
    marginBottom: '8px'
  },
  recommendationFrequency: {
    fontSize: '12px',
    color: '#6c757d'
  },
  button: {
    padding: '10px 20px',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500'
  },
  emptyState: {
    textAlign: 'center',
    padding: '40px',
    color: '#6c757d',
    fontSize: '16px'
  },
  loading: {
    textAlign: 'center',
    padding: '40px',
    color: '#6c757d',
    fontSize: '16px'
  }
};

// Made with Bob
