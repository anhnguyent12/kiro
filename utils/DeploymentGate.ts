/**
 * Deployment Gate utility for blocking deployments on test failures
 * Implements requirement 8.3 - deployment blocking on test failures
 */

import { DEPLOYMENT_CONFIG } from '@config/ci-config';
import { NotificationManager, NotificationData } from './NotificationManager';

export interface TestResult {
  testName: string;
  status: 'passed' | 'failed' | 'skipped';
  browser: string;
  duration: number;
  error?: string;
  screenshot?: string;
}

export interface DeploymentDecision {
  allowed: boolean;
  reason: string;
  failedBrowsers: string[];
  failureRate: number;
  recommendation: string;
}

export class DeploymentGate {
  private notificationManager: NotificationManager;

  constructor() {
    this.notificationManager = new NotificationManager();
  }

  /**
   * Analyze test results and determine if deployment should be allowed
   */
  async analyzeTestResults(
    testResults: TestResult[],
    environment: string = 'production'
  ): Promise<DeploymentDecision> {
    const analysis = this.performTestAnalysis(testResults);
    const decision = this.makeDeploymentDecision(analysis, environment);

    // Send notifications if deployment is blocked
    if (!decision.allowed && decision.failedBrowsers.length > 0) {
      await this.sendFailureNotifications(decision);
    }

    return decision;
  }

  /**
   * Perform detailed analysis of test results
   */
  private performTestAnalysis(testResults: TestResult[]) {
    const browsers = [...new Set(testResults.map(r => r.browser))];
    const failedBrowsers: string[] = [];
    const browserStats: Record<string, any> = {};

    browsers.forEach(browser => {
      const browserTests = testResults.filter(r => r.browser === browser);
      const failedTests = browserTests.filter(r => r.status === 'failed');
      const passedTests = browserTests.filter(r => r.status === 'passed');
      const skippedTests = browserTests.filter(r => r.status === 'skipped');

      browserStats[browser] = {
        total: browserTests.length,
        passed: passedTests.length,
        failed: failedTests.length,
        skipped: skippedTests.length,
        failureRate: (failedTests.length / browserTests.length) * 100
      };

      if (failedTests.length > 0) {
        failedBrowsers.push(browser);
      }
    });

    const totalTests = testResults.length;
    const totalFailed = testResults.filter(r => r.status === 'failed').length;
    const overallFailureRate = (totalFailed / totalTests) * 100;

    return {
      browsers,
      failedBrowsers,
      browserStats,
      totalTests,
      totalFailed,
      overallFailureRate
    };
  }

  /**
   * Make deployment decision based on analysis and environment
   */
  private makeDeploymentDecision(analysis: any, environment: string): DeploymentDecision {
    const { failedBrowsers, overallFailureRate } = analysis;
    
    // Check if this environment requires deployment blocking
    const shouldBlock = DEPLOYMENT_CONFIG.blockingEnvironments.includes(environment);
    
    if (!shouldBlock) {
      return {
        allowed: true,
        reason: `Deployment allowed - ${environment} environment does not block on test failures`,
        failedBrowsers,
        failureRate: overallFailureRate,
        recommendation: 'Monitor test results and fix failures in next release'
      };
    }

    // Block deployment if any tests failed in blocking environments
    if (failedBrowsers.length > 0) {
      return {
        allowed: false,
        reason: `Deployment blocked - tests failed on ${failedBrowsers.length} browser(s): ${failedBrowsers.join(', ')}`,
        failedBrowsers,
        failureRate: overallFailureRate,
        recommendation: 'Fix all failing tests before attempting deployment'
      };
    }

    // Allow deployment if all tests passed
    return {
      allowed: true,
      reason: 'Deployment allowed - all tests passed',
      failedBrowsers: [],
      failureRate: 0,
      recommendation: 'Deployment can proceed safely'
    };
  }

  /**
   * Send failure notifications
   */
  private async sendFailureNotifications(
    decision: DeploymentDecision
  ): Promise<void> {
    const notificationData: NotificationData = {
      repository: process.env.GITHUB_REPOSITORY || 'saucedemo-automation',
      branch: process.env.GITHUB_REF_NAME || 'main',
      commit: process.env.GITHUB_SHA || 'unknown',
      author: process.env.GITHUB_ACTOR || 'unknown',
      failedBrowsers: decision.failedBrowsers,
      actionUrl: process.env.GITHUB_SERVER_URL && process.env.GITHUB_REPOSITORY && process.env.GITHUB_RUN_ID
        ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
        : 'unknown',
      timestamp: new Date().toISOString(),
      workflow: process.env.GITHUB_WORKFLOW,
      runId: process.env.GITHUB_RUN_ID
    };

    await this.notificationManager.sendFailureNotifications(notificationData);
  }

  /**
   * Check for emergency override
   */
  checkEmergencyOverride(): boolean {
    const override = process.env.EMERGENCY_DEPLOYMENT_OVERRIDE;
    const approver = process.env.EMERGENCY_APPROVER;
    
    if (!override || override.toLowerCase() !== 'true') {
      return false;
    }

    if (!DEPLOYMENT_CONFIG.emergencyOverride.enabled) {
      console.warn('Emergency override requested but not enabled in configuration');
      return false;
    }

    if (DEPLOYMENT_CONFIG.emergencyOverride.requiresApproval) {
      const validApprovers = DEPLOYMENT_CONFIG.emergencyOverride.approvers;
      if (!approver || !validApprovers.includes(approver)) {
        console.warn(`Emergency override requires approval from: ${validApprovers.join(', ')}`);
        return false;
      }
    }

    console.log(`Emergency deployment override activated by: ${approver}`);
    return true;
  }

  /**
   * Generate deployment report
   */
  generateDeploymentReport(decision: DeploymentDecision, testResults: TestResult[]): string {
    const report = [
      '# Deployment Gate Report',
      '',
      `**Decision:** ${decision.allowed ? '✅ APPROVED' : '❌ BLOCKED'}`,
      `**Reason:** ${decision.reason}`,
      `**Overall Failure Rate:** ${decision.failureRate.toFixed(2)}%`,
      `**Timestamp:** ${new Date().toISOString()}`,
      ''
    ];

    if (decision.failedBrowsers.length > 0) {
      report.push('## Failed Browsers');
      decision.failedBrowsers.forEach(browser => {
        const browserFailures = testResults.filter(r => 
          r.browser === browser && r.status === 'failed'
        );
        report.push(`### ${browser} (${browserFailures.length} failures)`);
        browserFailures.forEach(failure => {
          report.push(`- **${failure.testName}**`);
          if (failure.error) {
            report.push(`  - Error: ${failure.error}`);
          }
          if (failure.screenshot) {
            report.push(`  - Screenshot: ${failure.screenshot}`);
          }
        });
        report.push('');
      });
    }

    report.push('## Recommendation');
    report.push(decision.recommendation);

    if (!decision.allowed) {
      report.push('');
      report.push('## Next Steps');
      report.push('1. Review the failed test details above');
      report.push('2. Fix the failing tests');
      report.push('3. Push the fixes to trigger a new test run');
      report.push('4. Deployment will be automatically approved when all tests pass');
    }

    return report.join('\n');
  }

  /**
   * Wait for grace period before blocking deployment
   */
  async waitGracePeriod(): Promise<void> {
    const gracePeriodMs = DEPLOYMENT_CONFIG.gracePeriod * 60 * 1000;
    
    if (gracePeriodMs > 0) {
      console.log(`Waiting ${DEPLOYMENT_CONFIG.gracePeriod} minutes grace period before blocking deployment...`);
      await new Promise(resolve => setTimeout(resolve, gracePeriodMs));
    }
  }

  /**
   * Create deployment summary for GitHub Actions
   */
  createGitHubActionsSummary(decision: DeploymentDecision): void {
    const summary = this.generateDeploymentReport(decision, []);
    
    // In GitHub Actions, this would write to GITHUB_STEP_SUMMARY
    if (process.env.GITHUB_STEP_SUMMARY) {
      require('fs').appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
    } else {
      console.log('Deployment Summary:');
      console.log(summary);
    }
  }
}