import { test, expect } from '@playwright/test';
import { ParallelExecutionUtils } from '@utils/ParallelExecutionUtils';
import { BrowserManager } from '@utils/BrowserManager';
import { getOptimalWorkerConfig, getParallelConfig, ResourceMonitor } from '@config/parallel-config';

test.describe('Parallel Execution Configuration Tests', () => {
  test('should get optimal worker configuration based on system resources', () => {
    const config = getOptimalWorkerConfig();
    
    expect(config.workers).toBeGreaterThan(0);
    expect(config.timeout).toBeGreaterThan(0);
    expect(typeof config.workers).toBe('number');
    expect(typeof config.timeout).toBe('number');
    
    console.log('Optimal worker configuration:', config);
  });

  test('should get parallel configuration with proper settings', () => {
    const config = getParallelConfig();
    
    expect(config.maxWorkers).toBeGreaterThan(0);
    expect(config.minWorkers).toBe(1);
    expect(config.workerTimeout).toBeGreaterThan(0);
    expect(config.testIsolation.enabled).toBe(true);
    expect(typeof config.performance.enableTracing).toBe('boolean');
    expect(typeof config.performance.enableVideo).toBe('boolean');
    expect(typeof config.performance.enableScreenshots).toBe('boolean');
    
    console.log('Parallel configuration:', JSON.stringify(config, null, 2));
  });

  test('should configure parallel test execution strategies', () => {
    const unitStrategy = ParallelExecutionUtils.configureParallelTest('unit');
    const integrationStrategy = ParallelExecutionUtils.configureParallelTest('integration');
    const e2eStrategy = ParallelExecutionUtils.configureParallelTest('e2e');
    const performanceStrategy = ParallelExecutionUtils.configureParallelTest('performance');
    
    // Unit tests should be fast and parallel
    expect(unitStrategy.parallel).toBe(true);
    expect(unitStrategy.timeout).toBeLessThan(30000);
    expect(unitStrategy.configureMode).toBe('parallel');
    
    // Integration tests should be parallel but with more time
    expect(integrationStrategy.parallel).toBe(true);
    expect(integrationStrategy.timeout).toBeGreaterThanOrEqual(30000);
    expect(integrationStrategy.configureMode).toBe('parallel');
    
    // E2E tests should be parallel but with even more time
    expect(e2eStrategy.parallel).toBe(true);
    expect(e2eStrategy.timeout).toBeGreaterThanOrEqual(60000);
    expect(e2eStrategy.configureMode).toBe('parallel');
    
    // Performance tests should be sequential
    expect(performanceStrategy.parallel).toBe(false);
    expect(performanceStrategy.workers).toBe(1);
    expect(performanceStrategy.configureMode).toBe('serial');
    
    console.log('Test strategies:', {
      unit: unitStrategy,
      integration: integrationStrategy,
      e2e: e2eStrategy,
      performance: performanceStrategy
    });
  });

  test('should record and retrieve test execution metrics', () => {
    const testName = 'sample-test';
    const startTime = Date.now();
    const endTime = startTime + 1500; // 1.5 seconds
    
    // Record execution
    ParallelExecutionUtils.recordTestExecution(testName, startTime, endTime, true);
    
    // Retrieve statistics
    const stats = ParallelExecutionUtils.getTestStatistics(testName);
    
    expect(stats).toBeDefined();
    expect(stats!.testName).toBe(testName);
    expect(stats!.totalExecutions).toBe(1);
    expect(stats!.averageExecutionTime).toBe(1500);
    expect(stats!.successRate).toBe(1);
    
    console.log('Test statistics:', stats);
  });

  test('should suggest optimal test distribution', () => {
    const testNames = [
      'fast-test-1',
      'fast-test-2',
      'slow-test-1',
      'medium-test-1',
      'medium-test-2'
    ];
    
    // Record some mock execution times
    ParallelExecutionUtils.recordTestExecution('fast-test-1', 0, 1000, true);
    ParallelExecutionUtils.recordTestExecution('fast-test-2', 0, 1200, true);
    ParallelExecutionUtils.recordTestExecution('slow-test-1', 0, 5000, true);
    ParallelExecutionUtils.recordTestExecution('medium-test-1', 0, 2500, true);
    ParallelExecutionUtils.recordTestExecution('medium-test-2', 0, 2800, true);
    
    const distribution = ParallelExecutionUtils.suggestTestDistribution(testNames, 3);
    
    expect(distribution.workerCount).toBe(3);
    expect(distribution.distribution).toHaveLength(3);
    expect(distribution.estimatedTotalTime).toBeGreaterThan(0);
    expect(Array.isArray(distribution.recommendations)).toBe(true);
    
    console.log('Test distribution:', JSON.stringify(distribution, null, 2));
  });

  test('should generate execution report with recommendations', () => {
    // Record some test executions with different patterns
    
    // Reliable test
    for (let i = 0; i < 5; i++) {
      ParallelExecutionUtils.recordTestExecution('reliable-test', 0, 1000, true);
    }
    
    // Flaky test (some failures)
    for (let i = 0; i < 5; i++) {
      ParallelExecutionUtils.recordTestExecution('flaky-test', 0, 1500, i < 3);
    }
    
    // Slow test
    for (let i = 0; i < 3; i++) {
      ParallelExecutionUtils.recordTestExecution('slow-test', 0, 35000, true);
    }
    
    const report = ParallelExecutionUtils.generateExecutionReport();
    
    expect(report.totalTests).toBeGreaterThan(0);
    expect(report.totalExecutions).toBeGreaterThan(0);
    expect(report.averageSuccessRate).toBeGreaterThan(0);
    expect(report.averageSuccessRate).toBeLessThanOrEqual(1);
    expect(Array.isArray(report.testStatistics)).toBe(true);
    expect(Array.isArray(report.recommendations)).toBe(true);
    
    // Should have recommendations for slow and flaky tests
    const slowTestRec = report.recommendations.find(r => r.type === 'slow_tests');
    const flakyTestRec = report.recommendations.find(r => r.type === 'flaky_tests');
    
    expect(slowTestRec).toBeDefined();
    expect(flakyTestRec).toBeDefined();
    
    console.log('Execution report:', JSON.stringify(report, null, 2));
  });

  test('should monitor resource usage during execution', () => {
    const monitor = new ResourceMonitor();
    
    // Simulate some work
    const start = Date.now();
    while (Date.now() - start < 100) {
      // Busy wait for 100ms
    }
    
    const usage = monitor.getResourceUsage();
    
    expect(usage.executionTime).toBeGreaterThanOrEqual(100);
    expect(typeof usage.memoryUsage.heapUsed).toBe('number');
    expect(typeof usage.memoryUsage.rss).toBe('number');
    expect(typeof usage.systemInfo.cpuCount).toBe('number');
    expect(typeof usage.systemInfo.totalMemoryGB).toBe('number');
    expect(Array.isArray(usage.systemInfo.loadAverage)).toBe(true);
    
    console.log('Resource usage:', usage);
  });

  test('should create optimized browser instances for parallel execution', async () => {
    const browser = await BrowserManager.launchBrowser('chromium');
    const context = await BrowserManager.createContext(browser);
    const page = await BrowserManager.createOptimizedPage(context);
    
    // Verify browser is properly configured
    const browserInfo = await BrowserManager.getBrowserInfo(browser);
    expect(browserInfo.name).toBe('chromium');
    expect(browserInfo.isConnected).toBe(true);
    expect(browserInfo.contextCount).toBeGreaterThan(0);
    
    // Verify page is optimized
    const viewport = page.viewportSize();
    expect(viewport?.width).toBe(1280);
    expect(viewport?.height).toBe(720);
    
    // Test basic navigation
    await page.goto('about:blank');
    expect(page.url()).toBe('about:blank');
    
    // Cleanup
    await page.close();
    await BrowserManager.closeContext(context);
    await BrowserManager.closeBrowser(browser);
    
    console.log('Browser info:', browserInfo);
  });

  test('should handle multiple parallel browser instances', async () => {
    const browsers = await Promise.all([
      BrowserManager.launchBrowser('chromium'),
      BrowserManager.launchBrowser('chromium')
    ]);
    
    const contexts = await Promise.all(
      browsers.map(browser => BrowserManager.createContext(browser))
    );
    
    const pages = await Promise.all(
      contexts.map(context => BrowserManager.createOptimizedPage(context))
    );
    
    // Test parallel navigation
    await Promise.all(
      pages.map(page => page.goto('about:blank'))
    );
    
    // Verify all pages loaded
    for (const page of pages) {
      expect(page.url()).toBe('about:blank');
    }
    
    // Cleanup all resources
    await Promise.all(pages.map(page => page.close()));
    await Promise.all(contexts.map(context => BrowserManager.closeContext(context)));
    await Promise.all(browsers.map(browser => BrowserManager.closeBrowser(browser)));
    
    console.log(`Successfully managed ${browsers.length} parallel browser instances`);
  });

  test('should log execution summary', () => {
    // This test mainly verifies the logging doesn't crash
    expect(() => {
      ParallelExecutionUtils.logExecutionSummary();
    }).not.toThrow();
    
    console.log('Execution summary logged successfully');
  });

  test.afterAll(() => {
    // Reset metrics after tests
    ParallelExecutionUtils.resetMetrics();
    
    // Log final resource usage
    BrowserManager.logResourceUsage('Parallel execution tests completed');
  });
});

// Configure this test suite for parallel execution
test.describe.configure({ mode: 'parallel' });