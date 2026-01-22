/**
 * Utilities for optimizing parallel test execution
 * Provides tools for test distribution, resource monitoring, and performance optimization
 */

import { LoadBalancer, ResourceMonitor, getExecutionStrategy } from '@config/parallel-config';

/**
 * Test execution optimizer for parallel runs
 */
export class ParallelExecutionUtils {
  private static executionMetrics: Map<string, ExecutionMetric[]> = new Map();
  private static resourceMonitor: ResourceMonitor = new ResourceMonitor();

  /**
   * Get test execution strategy configuration (without calling test.describe.configure)
   */
  static configureParallelTest(testType: 'unit' | 'integration' | 'e2e' | 'performance' = 'integration') {
    const strategy = getExecutionStrategy(testType);
    
    // Return strategy configuration without calling test.describe.configure
    // The caller should use this information to configure their test suite
    return {
      ...strategy,
      configureMode: strategy.parallel ? 'parallel' : 'serial'
    };
  }

  /**
   * Record test execution metrics for optimization
   */
  static recordTestExecution(testName: string, startTime: number, endTime: number, success: boolean) {
    const executionTime = endTime - startTime;
    const metric: ExecutionMetric = {
      testName,
      executionTime,
      success,
      timestamp: new Date(),
      resourceUsage: this.resourceMonitor.getResourceUsage()
    };

    if (!this.executionMetrics.has(testName)) {
      this.executionMetrics.set(testName, []);
    }

    const metrics = this.executionMetrics.get(testName)!;
    metrics.push(metric);

    // Keep only last 20 executions
    if (metrics.length > 20) {
      metrics.shift();
    }

    // Update load balancer
    LoadBalancer.recordTestTime(testName, executionTime);
  }

  /**
   * Get test execution statistics
   */
  static getTestStatistics(testName: string): TestStatistics | null {
    const metrics = this.executionMetrics.get(testName);
    if (!metrics || metrics.length === 0) {
      return null;
    }

    const executionTimes = metrics.map(m => m.executionTime);
    const successRate = metrics.filter(m => m.success).length / metrics.length;

    return {
      testName,
      totalExecutions: metrics.length,
      averageExecutionTime: executionTimes.reduce((sum, time) => sum + time, 0) / executionTimes.length,
      minExecutionTime: Math.min(...executionTimes),
      maxExecutionTime: Math.max(...executionTimes),
      successRate,
      lastExecution: metrics[metrics.length - 1].timestamp
    };
  }

  /**
   * Get all test statistics
   */
  static getAllTestStatistics(): TestStatistics[] {
    const stats: TestStatistics[] = [];
    
    for (const testName of this.executionMetrics.keys()) {
      const stat = this.getTestStatistics(testName);
      if (stat) {
        stats.push(stat);
      }
    }

    return stats.sort((a, b) => b.averageExecutionTime - a.averageExecutionTime);
  }

  /**
   * Suggest optimal test distribution for parallel execution
   */
  static suggestTestDistribution(testNames: string[], workerCount: number): TestDistribution {
    const distribution = LoadBalancer.suggestTestDistribution(testNames, workerCount);
    const statistics = this.getAllTestStatistics();
    
    return {
      workerCount,
      distribution,
      estimatedTotalTime: this.estimateTotalExecutionTime(distribution),
      recommendations: this.generateOptimizationRecommendations(statistics)
    };
  }

  /**
   * Estimate total execution time for a test distribution
   */
  private static estimateTotalExecutionTime(distribution: string[][]): number {
    let maxWorkerTime = 0;

    for (const workerTests of distribution) {
      let workerTime = 0;
      for (const testName of workerTests) {
        const avgTime = LoadBalancer.getAverageTestTime(testName);
        workerTime += avgTime;
      }
      maxWorkerTime = Math.max(maxWorkerTime, workerTime);
    }

    return maxWorkerTime;
  }

  /**
   * Generate optimization recommendations based on execution history
   */
  private static generateOptimizationRecommendations(statistics: TestStatistics[]): OptimizationRecommendation[] {
    const recommendations: OptimizationRecommendation[] = [];

    // Find slow tests
    const slowTests = statistics.filter(stat => stat.averageExecutionTime > 30000);
    if (slowTests.length > 0) {
      recommendations.push({
        type: 'slow_tests',
        message: `${slowTests.length} tests are taking longer than 30 seconds on average`,
        tests: slowTests.map(t => t.testName),
        suggestion: 'Consider optimizing these tests or running them with fewer workers'
      });
    }

    // Find flaky tests
    const flakyTests = statistics.filter(stat => stat.successRate < 0.95 && stat.totalExecutions >= 5);
    if (flakyTests.length > 0) {
      recommendations.push({
        type: 'flaky_tests',
        message: `${flakyTests.length} tests have success rate below 95%`,
        tests: flakyTests.map(t => t.testName),
        suggestion: 'Consider adding retry logic or improving test stability'
      });
    }

    // Check for resource-intensive tests
    const resourceIntensiveTests = statistics.filter(stat => {
      const metrics = this.executionMetrics.get(stat.testName);
      if (!metrics || metrics.length === 0) return false;
      
      const avgMemoryUsage = metrics.reduce((sum, m) => 
        sum + (m.resourceUsage.memoryUsage.heapUsed || 0), 0) / metrics.length;
      
      return avgMemoryUsage > 100; // More than 100MB average
    });

    if (resourceIntensiveTests.length > 0) {
      recommendations.push({
        type: 'resource_intensive',
        message: `${resourceIntensiveTests.length} tests are using significant memory`,
        tests: resourceIntensiveTests.map(t => t.testName),
        suggestion: 'Consider running these tests with fewer parallel workers'
      });
    }

    return recommendations;
  }

  /**
   * Create a test execution report
   */
  static generateExecutionReport(): ExecutionReport {
    const statistics = this.getAllTestStatistics();
    const totalTests = statistics.length;
    const totalExecutions = statistics.reduce((sum, stat) => sum + stat.totalExecutions, 0);
    const averageSuccessRate = statistics.reduce((sum, stat) => sum + stat.successRate, 0) / totalTests;
    const resourceUsage = this.resourceMonitor.getResourceUsage();

    return {
      timestamp: new Date(),
      totalTests,
      totalExecutions,
      averageSuccessRate,
      resourceUsage,
      testStatistics: statistics,
      recommendations: this.generateOptimizationRecommendations(statistics)
    };
  }

  /**
   * Reset execution metrics (useful for testing)
   */
  static resetMetrics(): void {
    this.executionMetrics.clear();
    this.resourceMonitor = new ResourceMonitor();
  }

  /**
   * Log execution summary
   */
  static logExecutionSummary(): void {
    const report = this.generateExecutionReport();
    
    console.log('\n=== Parallel Execution Summary ===');
    console.log(`Total Tests: ${report.totalTests}`);
    console.log(`Total Executions: ${report.totalExecutions}`);
    console.log(`Average Success Rate: ${(report.averageSuccessRate * 100).toFixed(2)}%`);
    console.log(`Resource Usage: ${report.resourceUsage.memoryUsage.heapUsed}MB heap, ${report.resourceUsage.executionTime}ms`);
    
    if (report.recommendations.length > 0) {
      console.log('\n=== Optimization Recommendations ===');
      report.recommendations.forEach(rec => {
        console.log(`- ${rec.type.toUpperCase()}: ${rec.message}`);
        console.log(`  Suggestion: ${rec.suggestion}`);
        if (rec.tests.length <= 5) {
          console.log(`  Affected tests: ${rec.tests.join(', ')}`);
        } else {
          console.log(`  Affected tests: ${rec.tests.slice(0, 5).join(', ')} and ${rec.tests.length - 5} more`);
        }
      });
    }
  }
}

/**
 * Test execution decorator for automatic metrics collection
 */
export function withExecutionMetrics(testName: string) {
  return function(target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const method = descriptor.value;
    
    descriptor.value = async function(...args: any[]) {
      const startTime = Date.now();
      let success = false;
      
      try {
        const result = await method.apply(this, args);
        success = true;
        return result;
      } catch (error) {
        success = false;
        throw error;
      } finally {
        const endTime = Date.now();
        ParallelExecutionUtils.recordTestExecution(testName, startTime, endTime, success);
      }
    };
    
    return descriptor;
  };
}

// Type definitions
interface ExecutionMetric {
  testName: string;
  executionTime: number;
  success: boolean;
  timestamp: Date;
  resourceUsage: any;
}

interface TestStatistics {
  testName: string;
  totalExecutions: number;
  averageExecutionTime: number;
  minExecutionTime: number;
  maxExecutionTime: number;
  successRate: number;
  lastExecution: Date;
}

interface TestDistribution {
  workerCount: number;
  distribution: string[][];
  estimatedTotalTime: number;
  recommendations: OptimizationRecommendation[];
}

interface OptimizationRecommendation {
  type: 'slow_tests' | 'flaky_tests' | 'resource_intensive';
  message: string;
  tests: string[];
  suggestion: string;
}

interface ExecutionReport {
  timestamp: Date;
  totalTests: number;
  totalExecutions: number;
  averageSuccessRate: number;
  resourceUsage: any;
  testStatistics: TestStatistics[];
  recommendations: OptimizationRecommendation[];
}