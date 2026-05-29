/**
 * Performance Tester Utility
 * Benchmarks queries and generates performance reports
 */

export interface IPerformanceTest {
  name: string;
  description: string;
  query: () => Promise<any>;
  iterations?: number;
  warmupIterations?: number;
}

export interface IPerformanceResult {
  name: string;
  description: string;
  iterations: number;
  totalTime: number;
  averageTime: number;
  minTime: number;
  maxTime: number;
  medianTime: number;
  standardDeviation: number;
  timings: number[];
  throughput: number; // Operations per second
  timestamp: number;
}

export interface IComparisonResult {
  baseline: IPerformanceResult;
  comparison: IPerformanceResult;
  percentageDifference: number;
  faster: 'baseline' | 'comparison' | 'equal';
  significantDifference: boolean;
}

export interface IPerformanceReport {
  title: string;
  timestamp: number;
  results: IPerformanceResult[];
  comparisons?: IComparisonResult[];
  summary: {
    totalTests: number;
    totalTime: number;
    fastestTest: string;
    slowestTest: string;
  };
}

class PerformanceTester {
  /**
   * Run a single performance test
   */
  async runTest(test: IPerformanceTest): Promise<IPerformanceResult> {
    const iterations = test.iterations || 10;
    const warmupIterations = test.warmupIterations || 2;
    const timings: number[] = [];

    console.log(`[Performance] Running test: ${test.name}`);

    // Warmup iterations
    for (let i = 0; i < warmupIterations; i++) {
      await test.query();
    }

    // Actual test iterations
    for (let i = 0; i < iterations; i++) {
      const start = performance.now();
      await test.query();
      const end = performance.now();
      timings.push(end - start);
    }

    // Calculate statistics
    const totalTime = timings.reduce((sum, time) => sum + time, 0);
    const averageTime = totalTime / iterations;
    const minTime = Math.min(...timings);
    const maxTime = Math.max(...timings);
    const medianTime = this.calculateMedian(timings);
    const standardDeviation = this.calculateStandardDeviation(timings, averageTime);
    const throughput = 1000 / averageTime; // Operations per second

    return {
      name: test.name,
      description: test.description,
      iterations,
      totalTime,
      averageTime,
      minTime,
      maxTime,
      medianTime,
      standardDeviation,
      timings,
      throughput,
      timestamp: Date.now()
    };
  }

  /**
   * Run multiple tests and generate a report
   */
  async runTests(tests: IPerformanceTest[], title = 'Performance Test Report'): Promise<IPerformanceReport> {
    const results: IPerformanceResult[] = [];

    for (const test of tests) {
      const result = await this.runTest(test);
      results.push(result);
    }

    const totalTime = results.reduce((sum, r) => sum + r.totalTime, 0);
    const fastest = results.reduce((min, r) => r.averageTime < min.averageTime ? r : min);
    const slowest = results.reduce((max, r) => r.averageTime > max.averageTime ? r : max);

    return {
      title,
      timestamp: Date.now(),
      results,
      summary: {
        totalTests: results.length,
        totalTime,
        fastestTest: fastest.name,
        slowestTest: slowest.name
      }
    };
  }

  /**
   * Compare two performance results
   */
  compareResults(baseline: IPerformanceResult, comparison: IPerformanceResult): IComparisonResult {
    const percentageDifference = ((comparison.averageTime - baseline.averageTime) / baseline.averageTime) * 100;
    
    let faster: 'baseline' | 'comparison' | 'equal';
    if (Math.abs(percentageDifference) < 5) {
      faster = 'equal';
    } else if (percentageDifference < 0) {
      faster = 'comparison';
    } else {
      faster = 'baseline';
    }

    // Check if difference is statistically significant
    const significantDifference = this.isSignificantDifference(baseline, comparison);

    return {
      baseline,
      comparison,
      percentageDifference,
      faster,
      significantDifference
    };
  }

  /**
   * Benchmark query variations
   */
  async benchmarkVariations(
    variations: Array<{ name: string; query: () => Promise<any> }>,
    iterations = 10
  ): Promise<IPerformanceReport> {
    const tests: IPerformanceTest[] = variations.map(v => ({
      name: v.name,
      description: `Variation: ${v.name}`,
      query: v.query,
      iterations
    }));

    const report = await this.runTests(tests, 'Query Variation Benchmark');

    // Add comparisons
    if (report.results.length > 1) {
      const baseline = report.results[0];
      report.comparisons = report.results.slice(1).map(result => 
        this.compareResults(baseline, result)
      );
    }

    return report;
  }

  /**
   * Test with different data volumes
   */
  async testDataVolumes(
    queryFactory: (recordCount: number) => () => Promise<any>,
    volumes: number[] = [100, 500, 1000, 5000, 10000]
  ): Promise<IPerformanceReport> {
    const tests: IPerformanceTest[] = volumes.map(volume => ({
      name: `${volume} records`,
      description: `Query with ${volume} records`,
      query: queryFactory(volume),
      iterations: 5
    }));

    return this.runTests(tests, 'Data Volume Performance Test');
  }

  /**
   * Generate performance report as text
   */
  generateTextReport(report: IPerformanceReport): string {
    let text = `${report.title}\n`;
    text += `Generated: ${new Date(report.timestamp).toLocaleString()}\n`;
    text += `${'='.repeat(60)}\n\n`;

    text += `Summary:\n`;
    text += `  Total Tests: ${report.summary.totalTests}\n`;
    text += `  Total Time: ${this.formatTime(report.summary.totalTime)}\n`;
    text += `  Fastest: ${report.summary.fastestTest}\n`;
    text += `  Slowest: ${report.summary.slowestTest}\n\n`;

    text += `Results:\n`;
    text += `${'-'.repeat(60)}\n`;

    report.results.forEach((result, index) => {
      text += `\n${index + 1}. ${result.name}\n`;
      text += `   ${result.description}\n`;
      text += `   Average: ${this.formatTime(result.averageTime)}\n`;
      text += `   Min: ${this.formatTime(result.minTime)}\n`;
      text += `   Max: ${this.formatTime(result.maxTime)}\n`;
      text += `   Median: ${this.formatTime(result.medianTime)}\n`;
      text += `   Std Dev: ${this.formatTime(result.standardDeviation)}\n`;
      text += `   Throughput: ${result.throughput.toFixed(2)} ops/sec\n`;
    });

    if (report.comparisons && report.comparisons.length > 0) {
      text += `\n${'-'.repeat(60)}\n`;
      text += `Comparisons (vs ${report.results[0].name}):\n`;
      text += `${'-'.repeat(60)}\n`;

      report.comparisons.forEach((comp, index) => {
        text += `\n${index + 1}. ${comp.comparison.name}\n`;
        const sign = comp.percentageDifference > 0 ? '+' : '';
        text += `   Difference: ${sign}${comp.percentageDifference.toFixed(2)}%\n`;
        text += `   Faster: ${comp.faster}\n`;
        text += `   Significant: ${comp.significantDifference ? 'Yes' : 'No'}\n`;
      });
    }

    return text;
  }

  /**
   * Export report as JSON
   */
  exportJSON(report: IPerformanceReport): string {
    return JSON.stringify(report, null, 2);
  }

  /**
   * Export report as CSV
   */
  exportCSV(report: IPerformanceReport): string {
    const headers = [
      'Name',
      'Description',
      'Iterations',
      'Average (ms)',
      'Min (ms)',
      'Max (ms)',
      'Median (ms)',
      'Std Dev (ms)',
      'Throughput (ops/sec)'
    ];

    const rows = report.results.map(r => [
      r.name,
      r.description,
      r.iterations.toString(),
      r.averageTime.toFixed(2),
      r.minTime.toFixed(2),
      r.maxTime.toFixed(2),
      r.medianTime.toFixed(2),
      r.standardDeviation.toFixed(2),
      r.throughput.toFixed(2)
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  /**
   * Calculate median of an array
   */
  private calculateMedian(values: number[]): number {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);

    if (sorted.length % 2 === 0) {
      return (sorted[mid - 1] + sorted[mid]) / 2;
    } else {
      return sorted[mid];
    }
  }

  /**
   * Calculate standard deviation
   */
  private calculateStandardDeviation(values: number[], mean: number): number {
    const squaredDiffs = values.map(value => Math.pow(value - mean, 2));
    const avgSquaredDiff = squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;
    return Math.sqrt(avgSquaredDiff);
  }

  /**
   * Check if difference is statistically significant (simple t-test approximation)
   */
  private isSignificantDifference(baseline: IPerformanceResult, comparison: IPerformanceResult): boolean {
    // Simple check: if the difference is more than 2 standard deviations
    const pooledStdDev = Math.sqrt(
      (Math.pow(baseline.standardDeviation, 2) + Math.pow(comparison.standardDeviation, 2)) / 2
    );
    const difference = Math.abs(baseline.averageTime - comparison.averageTime);
    return difference > (2 * pooledStdDev);
  }

  /**
   * Format time for display
   */
  private formatTime(ms: number): string {
    if (ms < 1) {
      return `${(ms * 1000).toFixed(2)}μs`;
    } else if (ms < 1000) {
      return `${ms.toFixed(2)}ms`;
    } else {
      return `${(ms / 1000).toFixed(2)}s`;
    }
  }
}

// Singleton instance
export const performanceTester = new PerformanceTester();

// Made with Bob
