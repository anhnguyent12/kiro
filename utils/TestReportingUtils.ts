/**
 * Test Reporting Utilities for comprehensive test reporting
 * Integrates AdvancedReporter and ScreenshotManager
 * Implements requirements 8.1 and 8.4
 */

import { Page } from '@playwright/test';
import { AdvancedReporter, DetailedTestReport } from './AdvancedReporter';
import { ScreenshotManager, ScreenshotMetadata } from './ScreenshotManager';
import { TestResult, TestStatus } from '@data/types';
import * as fs from 'fs';
import * as path from 'path';

export interface TestReportingConfig {
  enableScreenshots: boolean;
  enableAdvancedReporting: boolean;
  screenshotOnSuccess: boolean;
  screenshotOnFailure: boolean;
  screenshotOnStep: boolean;
  reportOutputDir: string;
  screenshotOutputDir: string;
}

export interface TestExecutionContext {
  testName: string;
  browser: string;
  user: string;
  startTime: number;
  endTime?: number;
  status?: TestStatus;
  error?: string;
  screenshots: ScreenshotMetadata[];
}

export class TestReportingUtils {
  private advancedReporter: AdvancedReporter;
  private screenshotManager: ScreenshotManager;
  private config: TestReportingConfig;
  private testResults: TestResult[] = [];
  private activeTests: Map<string, TestExecutionContext> = new Map();

  constructor(config: Partial<TestReportingConfig> = {}) {
    this.config = {
      enableScreenshots: true,
      enableAdvancedReporting: true,
      screenshotOnSuccess: false,
      screenshotOnFailure: true,
      screenshotOnStep: false,
      reportOutputDir: 'reports',
      screenshotOutputDir: 'reports/screenshots',
      ...config
    };

    this.advancedReporter = new AdvancedReporter({
      outputDir: this.config.reportOutputDir,
      includeScreenshots: this.config.enableScreenshots,
      generateHtml: true,
      generateJson: true
    });

    this.screenshotManager = new ScreenshotManager({
      outputDir: this.config.screenshotOutputDir
    });
  }

  /**
   * Start tracking a test execution
   */
  startTest(testName: string, browser: string, user: string): string {
    const testId = this.generateTestId(testName, browser, user);
    
    const context: TestExecutionContext = {
      testName,
      browser,
      user,
      startTime: Date.now(),
      screenshots: []
    };

    this.activeTests.set(testId, context);
    console.log(`🚀 Started tracking test: ${testName} (${browser}, ${user})`);
    
    return testId;
  }

  /**
   * End tracking a test execution
   */
  async endTest(
    testId: string,
    status: TestStatus,
    error?: string,
    page?: Page
  ): Promise<TestResult> {
    const context = this.activeTests.get(testId);
    if (!context) {
      throw new Error(`Test context not found for ID: ${testId}`);
    }

    context.endTime = Date.now();
    context.status = status;
    context.error = error;

    // Capture screenshot on failure if enabled
    if (status === TestStatus.FAILED && this.config.screenshotOnFailure && page) {
      try {
        const screenshot = await this.screenshotManager.captureFailureScreenshot(
          page,
          context.testName,
          context.browser,
          context.user
        );
        context.screenshots.push(screenshot);
      } catch (screenshotError) {
        console.warn('Failed to capture failure screenshot:', screenshotError);
      }
    }

    // Capture screenshot on success if enabled
    if (status === TestStatus.PASSED && this.config.screenshotOnSuccess && page) {
      try {
        const screenshot = await this.screenshotManager.captureSuccessScreenshot(
          page,
          context.testName,
          context.browser,
          context.user
        );
        context.screenshots.push(screenshot);
      } catch (screenshotError) {
        console.warn('Failed to capture success screenshot:', screenshotError);
      }
    }

    const testResult: TestResult = {
      testName: context.testName,
      status,
      duration: (context.endTime || Date.now()) - context.startTime,
      browser: context.browser,
      user: context.user,
      error,
      screenshot: context.screenshots.length > 0 ? context.screenshots[0].filePath : undefined
    };

    this.testResults.push(testResult);
    this.activeTests.delete(testId);

    console.log(`✅ Completed test: ${context.testName} - ${status} (${testResult.duration}ms)`);
    return testResult;
  }

  /**
   * Capture step screenshot during test execution
   */
  async captureStepScreenshot(
    testId: string,
    page: Page,
    stepName: string
  ): Promise<ScreenshotMetadata | null> {
    if (!this.config.screenshotOnStep) {
      return null;
    }

    const context = this.activeTests.get(testId);
    if (!context) {
      console.warn(`Cannot capture step screenshot: Test context not found for ID: ${testId}`);
      return null;
    }

    try {
      const screenshot = await this.screenshotManager.captureStepScreenshot(
        page,
        context.testName,
        context.browser,
        context.user,
        stepName
      );
      
      context.screenshots.push(screenshot);
      return screenshot;
    } catch (error) {
      console.warn(`Failed to capture step screenshot for ${stepName}:`, error);
      return null;
    }
  }

  /**
   * Generate comprehensive test report
   */
  async generateReport(): Promise<DetailedTestReport> {
    if (!this.config.enableAdvancedReporting) {
      console.log('Advanced reporting is disabled');
      return this.createBasicReport();
    }

    console.log('🔄 Generating comprehensive test report...');
    
    try {
      const report = await this.advancedReporter.generateReport(this.testResults);
      
      // Add screenshot statistics to the report
      const screenshotStats = this.screenshotManager.getScreenshotStats();
      console.log(`📊 Screenshot statistics: ${screenshotStats.totalScreenshots} screenshots, ${this.formatFileSize(screenshotStats.totalSize)} total`);
      
      return report;
    } catch (error) {
      console.error('❌ Failed to generate advanced report:', error);
      throw error;
    }
  }

  /**
   * Generate test summary for CI/CD integration
   */
  generateCISummary(): {
    totalTests: number;
    passed: number;
    failed: number;
    skipped: number;
    passRate: number;
    totalDuration: number;
    shouldBlockDeployment: boolean;
  } {
    const total = this.testResults.length;
    const passed = this.testResults.filter(r => r.status === TestStatus.PASSED).length;
    const failed = this.testResults.filter(r => r.status === TestStatus.FAILED).length;
    const skipped = this.testResults.filter(r => r.status === TestStatus.SKIPPED).length;
    const totalDuration = this.testResults.reduce((sum, r) => sum + r.duration, 0);
    const passRate = total > 0 ? (passed / total) * 100 : 0;

    // Block deployment if there are failures or pass rate is below threshold
    const shouldBlockDeployment = failed > 0 || passRate < 90;

    return {
      totalTests: total,
      passed,
      failed,
      skipped,
      passRate: Math.round(passRate * 100) / 100,
      totalDuration,
      shouldBlockDeployment
    };
  }

  /**
   * Export test results for external systems
   */
  async exportResults(format: 'json' | 'csv' | 'xml' = 'json'): Promise<string> {
    const outputDir = this.config.reportOutputDir;
    let filePath: string;
    let content: string;

    switch (format) {
      case 'json':
        filePath = path.join(outputDir, 'test-results-export.json');
        content = JSON.stringify(this.testResults, null, 2);
        break;
        
      case 'csv':
        filePath = path.join(outputDir, 'test-results-export.csv');
        content = this.generateCsvContent();
        break;
        
      case 'xml':
        filePath = path.join(outputDir, 'test-results-export.xml');
        content = this.generateXmlContent();
        break;
        
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }

    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`📤 Test results exported to: ${filePath}`);
    
    return filePath;
  }

  /**
   * Clean up old test artifacts
   */
  async cleanup(maxAgeHours: number = 24): Promise<void> {
    console.log('🧹 Cleaning up old test artifacts...');
    
    try {
      const deletedScreenshots = await this.screenshotManager.cleanOldScreenshots(maxAgeHours);
      console.log(`✅ Cleanup completed: ${deletedScreenshots} old screenshots removed`);
    } catch (error) {
      console.error('❌ Error during cleanup:', error);
    }
  }

  /**
   * Get current test statistics
   */
  getTestStatistics(): {
    totalTests: number;
    activeTests: number;
    completedTests: number;
    passRate: number;
    averageDuration: number;
    screenshotCount: number;
  } {
    const completedTests = this.testResults.length;
    const activeTests = this.activeTests.size;
    const totalTests = completedTests + activeTests;
    
    const passed = this.testResults.filter(r => r.status === TestStatus.PASSED).length;
    const passRate = completedTests > 0 ? (passed / completedTests) * 100 : 0;
    
    const totalDuration = this.testResults.reduce((sum, r) => sum + r.duration, 0);
    const averageDuration = completedTests > 0 ? totalDuration / completedTests : 0;
    
    const screenshotStats = this.screenshotManager.getScreenshotStats();

    return {
      totalTests,
      activeTests,
      completedTests,
      passRate: Math.round(passRate * 100) / 100,
      averageDuration: Math.round(averageDuration),
      screenshotCount: screenshotStats.totalScreenshots
    };
  }

  /**
   * Generate test ID
   */
  private generateTestId(testName: string, browser: string, user: string): string {
    const timestamp = Date.now();
    const hash = this.simpleHash(`${testName}-${browser}-${user}-${timestamp}`);
    return `test_${hash}`;
  }

  /**
   * Simple hash function
   */
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Create basic report when advanced reporting is disabled
   */
  private createBasicReport(): DetailedTestReport {
    const summary = {
      total: this.testResults.length,
      passed: this.testResults.filter(r => r.status === TestStatus.PASSED).length,
      failed: this.testResults.filter(r => r.status === TestStatus.FAILED).length,
      skipped: this.testResults.filter(r => r.status === TestStatus.SKIPPED).length,
      passRate: 0,
      totalDuration: this.testResults.reduce((sum, r) => sum + r.duration, 0),
      averageDuration: 0
    };

    summary.passRate = summary.total > 0 ? (summary.passed / summary.total) * 100 : 0;
    summary.averageDuration = summary.total > 0 ? summary.totalDuration / summary.total : 0;

    return {
      timestamp: new Date().toISOString(),
      summary,
      suites: [],
      browsers: [...new Set(this.testResults.map(r => r.browser))],
      users: [...new Set(this.testResults.map(r => r.user))],
      environment: {
        os: process.platform,
        node: process.version,
        playwright: 'unknown',
        ci: !!process.env.CI
      },
      artifacts: {
        screenshots: [],
        videos: [],
        traces: []
      }
    };
  }

  /**
   * Generate CSV content for export
   */
  private generateCsvContent(): string {
    const headers = ['Test Name', 'Status', 'Duration (ms)', 'Browser', 'User', 'Error', 'Screenshot'];
    const rows = this.testResults.map(result => [
      `"${result.testName.replace(/"/g, '""')}"`,
      result.status,
      result.duration.toString(),
      result.browser,
      result.user,
      result.error ? `"${result.error.replace(/"/g, '""')}"` : '',
      result.screenshot || ''
    ]);

    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  }

  /**
   * Generate XML content for export
   */
  private generateXmlContent(): string {
    const testCases = this.testResults.map(result => {
      const duration = (result.duration / 1000).toFixed(3);
      
      if (result.status === TestStatus.FAILED) {
        return `    <testcase name="${this.escapeXml(result.testName)}" classname="${result.browser}.${result.user}" time="${duration}">
      <failure message="Test failed">${this.escapeXml(result.error || 'Test failed')}</failure>
    </testcase>`;
      } else if (result.status === TestStatus.SKIPPED) {
        return `    <testcase name="${this.escapeXml(result.testName)}" classname="${result.browser}.${result.user}" time="${duration}">
      <skipped />
    </testcase>`;
      } else {
        return `    <testcase name="${this.escapeXml(result.testName)}" classname="${result.browser}.${result.user}" time="${duration}" />`;
      }
    }).join('\n');

    const summary = this.generateCISummary();

    return `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="Saucedemo Automation Tests" 
           tests="${summary.totalTests}" 
           failures="${summary.failed}" 
           skipped="${summary.skipped}" 
           time="${(summary.totalDuration / 1000).toFixed(3)}">
${testCases}
</testsuite>`;
  }

  /**
   * Escape XML special characters
   */
  private escapeXml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * Format file size for display
   */
  private formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}