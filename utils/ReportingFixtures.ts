/**
 * Playwright test fixtures for automatic test reporting
 * Integrates TestReportingUtils with Playwright test framework
 * Implements requirements 8.1 and 8.4
 */

import { test as base } from '@playwright/test';
import { TestReportingUtils } from './TestReportingUtils';
import { TestStatus } from '@data/types';

// Extend the base test with reporting utilities
export interface ReportingFixtures {
  reportingUtils: TestReportingUtils;
  testTracker: {
    startTest: (testName: string, browser: string, user: string) => string;
    endTest: (testId: string, status: TestStatus, error?: string) => Promise<void>;
    captureStep: (testId: string, stepName: string) => Promise<void>;
  };
}

// Global reporting utils instance
let globalReportingUtils: TestReportingUtils | null = null;

export const test = base.extend<ReportingFixtures>({
  // Reporting utilities fixture
  reportingUtils: async ({}, use) => {
    if (!globalReportingUtils) {
      globalReportingUtils = new TestReportingUtils({
        enableScreenshots: true,
        enableAdvancedReporting: true,
        screenshotOnFailure: true,
        screenshotOnSuccess: false,
        screenshotOnStep: false
      });
    }
    
    await use(globalReportingUtils);
  },

  // Test tracker fixture for easy test tracking
  testTracker: async ({ page, reportingUtils }, use, testInfo) => {
    let currentTestId: string | null = null;

    const tracker = {
      startTest: (testName: string, browser: string, user: string): string => {
        currentTestId = reportingUtils.startTest(testName, browser, user);
        return currentTestId;
      },

      endTest: async (testId: string, status: TestStatus, error?: string): Promise<void> => {
        await reportingUtils.endTest(testId, status, error, page);
        currentTestId = null;
      },

      captureStep: async (testId: string, stepName: string): Promise<void> => {
        await reportingUtils.captureStepScreenshot(testId, page, stepName);
      }
    };

    await use(tracker);

    // Auto-cleanup: End test if it wasn't explicitly ended
    if (currentTestId) {
      const status = testInfo.status === 'passed' ? TestStatus.PASSED :
                    testInfo.status === 'failed' ? TestStatus.FAILED :
                    TestStatus.SKIPPED;
      
      const error = testInfo.errors.length > 0 ? testInfo.errors[0].message : undefined;
      
      try {
        await reportingUtils.endTest(currentTestId, status, error, page);
      } catch (cleanupError) {
        console.warn('Error during test cleanup:', cleanupError);
      }
    }
  }
});

/**
 * Auto-reporting test that automatically tracks test execution
 */
export const autoReportingTest = base.extend<ReportingFixtures & { autoTracker: string }>({
  reportingUtils: async ({}, use) => {
    if (!globalReportingUtils) {
      globalReportingUtils = new TestReportingUtils({
        enableScreenshots: true,
        enableAdvancedReporting: true,
        screenshotOnFailure: true,
        screenshotOnSuccess: false,
        screenshotOnStep: false
      });
    }
    
    await use(globalReportingUtils);
  },

  testTracker: async ({ page, reportingUtils }, use, testInfo) => {
    let currentTestId: string | null = null;

    const tracker = {
      startTest: (testName: string, browser: string, user: string): string => {
        currentTestId = reportingUtils.startTest(testName, browser, user);
        return currentTestId;
      },

      endTest: async (testId: string, status: TestStatus, error?: string): Promise<void> => {
        await reportingUtils.endTest(testId, status, error, page);
        currentTestId = null;
      },

      captureStep: async (testId: string, stepName: string): Promise<void> => {
        await reportingUtils.captureStepScreenshot(testId, page, stepName);
      }
    };

    await use(tracker);

    // Auto-cleanup
    if (currentTestId) {
      const status = testInfo.status === 'passed' ? TestStatus.PASSED :
                    testInfo.status === 'failed' ? TestStatus.FAILED :
                    TestStatus.SKIPPED;
      
      const error = testInfo.errors.length > 0 ? testInfo.errors[0].message : undefined;
      
      try {
        await reportingUtils.endTest(currentTestId, status, error, page);
      } catch (cleanupError) {
        console.warn('Error during test cleanup:', cleanupError);
      }
    }
  },

  // Auto-tracker that automatically starts tracking based on test info
  autoTracker: async ({ testTracker }, use, testInfo) => {
    // Extract browser and user from test info
    const browser = testInfo.project.name || 'unknown';
    const testTitle = testInfo.title;
    
    // Try to extract user from test title or use default
    let user = 'unknown';
    const userMatch = testTitle.match(/(standard_user|locked_out_user|problem_user|performance_glitch_user)/);
    if (userMatch) {
      user = userMatch[1];
    }

    // Start tracking automatically
    const testId = testTracker.startTest(testTitle, browser, user);
    
    await use(testId);
    
    // End tracking will be handled by testTracker fixture cleanup
  }
});

/**
 * Generate final report after all tests complete
 */
export async function generateFinalReport(): Promise<void> {
  if (globalReportingUtils) {
    try {
      console.log('\n🔄 Generating final test report...');
      await globalReportingUtils.generateReport();
      
      const summary = globalReportingUtils.generateCISummary();
      console.log('\n📊 Test Execution Summary:');
      console.log(`   Total Tests: ${summary.totalTests}`);
      console.log(`   Passed: ${summary.passed}`);
      console.log(`   Failed: ${summary.failed}`);
      console.log(`   Skipped: ${summary.skipped}`);
      console.log(`   Pass Rate: ${summary.passRate}%`);
      console.log(`   Total Duration: ${Math.round(summary.totalDuration / 1000)}s`);
      
      if (summary.shouldBlockDeployment) {
        console.log('\n❌ DEPLOYMENT SHOULD BE BLOCKED due to test failures or low pass rate');
      } else {
        console.log('\n✅ All tests passed - deployment can proceed');
      }

      // Export results for CI/CD
      await globalReportingUtils.exportResults('json');
      await globalReportingUtils.exportResults('xml');
      
      console.log('\n✅ Final test report generated successfully');
      
    } catch (error) {
      console.error('\n❌ Error generating final report:', error);
    }
  }
}

/**
 * Cleanup old test artifacts
 */
export async function cleanupTestArtifacts(maxAgeHours: number = 24): Promise<void> {
  if (globalReportingUtils) {
    await globalReportingUtils.cleanup(maxAgeHours);
  }
}

/**
 * Get current test statistics
 */
export function getTestStatistics() {
  if (globalReportingUtils) {
    return globalReportingUtils.getTestStatistics();
  }
  
  return {
    totalTests: 0,
    activeTests: 0,
    completedTests: 0,
    passRate: 0,
    averageDuration: 0,
    screenshotCount: 0
  };
}

export { expect } from '@playwright/test';