/**
 * CI/CD Configuration for Saucedemo Automation Tests
 * Handles failure notifications, retry strategies, and deployment blocking
 */

export interface CIConfig {
  retryAttempts: number;
  retryDelay: number;
  failureThreshold: number;
  notificationChannels: NotificationChannel[];
  deploymentBlocking: boolean;
  artifactRetention: number;
}

export interface NotificationChannel {
  type: 'slack' | 'email' | 'github-issue';
  enabled: boolean;
  config: Record<string, any>;
}

export const CI_CONFIG: CIConfig = {
  // Retry strategies for flaky tests (requirement 8.3)
  retryAttempts: 2,
  retryDelay: 30, // seconds
  
  // Failure threshold (percentage of tests that can fail before blocking deployment)
  failureThreshold: 0, // 0% - any failure blocks deployment
  
  // Notification channels for failed tests
  notificationChannels: [
    {
      type: 'slack',
      enabled: true,
      config: {
        channel: '#qa-alerts',
        webhook: process.env.SLACK_WEBHOOK,
        mentionOnFailure: ['@qa-team', '@dev-team']
      }
    },
    {
      type: 'email',
      enabled: true,
      config: {
        recipients: process.env.NOTIFICATION_EMAILS?.split(',') || [],
        subject: '🚨 Saucedemo Tests Failed - Action Required'
      }
    },
    {
      type: 'github-issue',
      enabled: true,
      config: {
        labels: ['test-failure', 'automated', 'bug'],
        assignees: process.env.DEFAULT_ASSIGNEES?.split(',') || [],
        autoClose: true // Close issues when tests pass again
      }
    }
  ],
  
  // Block deployment on test failures (requirement 8.3)
  deploymentBlocking: true,
  
  // Artifact retention in days
  artifactRetention: 30
};

/**
 * Get CI configuration based on environment
 */
export function getCIConfig(): CIConfig {
  const env = process.env.NODE_ENV || 'development';
  
  // Override config for different environments
  if (env === 'production') {
    return {
      ...CI_CONFIG,
      retryAttempts: 3, // More retries in production
      failureThreshold: 0, // Strict - no failures allowed
      deploymentBlocking: true
    };
  }
  
  if (env === 'staging') {
    return {
      ...CI_CONFIG,
      retryAttempts: 2,
      failureThreshold: 5, // Allow 5% failure rate in staging
      deploymentBlocking: true
    };
  }
  
  // Development environment
  return {
    ...CI_CONFIG,
    retryAttempts: 1,
    failureThreshold: 10, // More lenient in development
    deploymentBlocking: false
  };
}

/**
 * Failure notification templates
 */
export const NOTIFICATION_TEMPLATES = {
  slack: {
    failure: `
🚨 **Saucedemo Tests Failed** 🚨

**Repository:** {{repository}}
**Branch:** {{branch}}
**Commit:** {{commit}}
**Author:** {{author}}
**Failed Browsers:** {{failedBrowsers}}

**Action Required:**
• Check test results: {{actionUrl}}
• Fix failing tests
• Push fixes to re-run tests

{{mentions}}
    `,
    success: `
✅ **Saucedemo Tests Recovered** ✅

All tests are now passing after previous failures.

**Repository:** {{repository}}
**Branch:** {{branch}}
**Commit:** {{commit}}
**Fixed by:** {{author}}
    `
  },
  
  email: {
    failure: `
Subject: 🚨 Saucedemo Tests Failed - Action Required

Dear Team,

The automated tests for Saucedemo have failed and require immediate attention.

Details:
- Repository: {{repository}}
- Branch: {{branch}}
- Commit: {{commit}}
- Author: {{author}}
- Failed Browsers: {{failedBrowsers}}
- Timestamp: {{timestamp}}

Action Required:
1. Review the test failure logs: {{actionUrl}}
2. Fix the failing tests
3. Push the fixes to trigger a new test run

Note: Deployment has been blocked until all tests pass.

Best regards,
Automated Testing System
    `,
    success: `
Subject: ✅ Saucedemo Tests Recovered

Dear Team,

Good news! The Saucedemo tests are now passing after the previous failures.

Details:
- Repository: {{repository}}
- Branch: {{branch}}
- Commit: {{commit}}
- Fixed by: {{author}}
- Timestamp: {{timestamp}}

Deployment can now proceed normally.

Best regards,
Automated Testing System
    `
  },
  
  githubIssue: {
    failure: `
## 🚨 Test Failure Report

**Repository:** {{repository}}
**Branch:** {{branch}}
**Commit:** {{commit}}
**Author:** {{author}}
**Workflow:** {{workflow}}
**Run ID:** {{runId}}

### Failed Browsers
{{failedBrowsersList}}

### Details
Tests failed during automated execution. Please check the [workflow run]({{actionUrl}}) for detailed information.

### Action Required
1. Review the test failure logs
2. Fix the failing tests
3. Push the fixes to trigger a new test run

This issue will be automatically closed when tests pass again.

### Test Artifacts
- [HTML Reports]({{htmlReportUrl}})
- [JSON Results]({{jsonResultsUrl}})
- [Screenshots]({{screenshotsUrl}})
    `
  }
};

/**
 * Deployment blocking configuration
 */
export const DEPLOYMENT_CONFIG = {
  // Environments where deployment should be blocked on test failure
  blockingEnvironments: ['production', 'staging'],
  
  // Grace period before blocking deployment (in minutes)
  gracePeriod: 5,
  
  // Override settings for emergency deployments
  emergencyOverride: {
    enabled: true,
    requiresApproval: true,
    approvers: process.env.EMERGENCY_APPROVERS?.split(',') || []
  }
};

/**
 * Retry configuration for different types of failures
 */
export const RETRY_CONFIG = {
  // Network-related failures
  network: {
    attempts: 3,
    delay: 60, // seconds
    backoff: 'exponential'
  },
  
  // Browser launch failures
  browser: {
    attempts: 2,
    delay: 30,
    backoff: 'linear'
  },
  
  // Flaky test failures
  flaky: {
    attempts: 2,
    delay: 10,
    backoff: 'linear'
  },
  
  // Infrastructure failures
  infrastructure: {
    attempts: 3,
    delay: 120,
    backoff: 'exponential'
  }
};