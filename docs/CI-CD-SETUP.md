# CI/CD Setup for Saucedemo Automation

This document describes the CI/CD setup for the Saucedemo automation testing framework, including failure handling, notifications, and deployment blocking.

## Overview

The CI/CD pipeline is implemented using GitHub Actions and provides:

- ✅ Automated test execution on push/PR
- 🌐 Matrix builds for multiple browsers (Chrome, Firefox, Safari)
- 📊 Artifact collection for test results
- 🚨 Failure notifications via multiple channels
- 🛡️ Deployment blocking on test failures
- 🔄 Retry strategies for flaky tests

## Workflows

### 1. Main Test Workflow (`saucedemo-tests.yml`)

Basic workflow that runs tests across multiple browsers:

```yaml
# Triggers
- Push to main/develop branches
- Pull requests to main/develop
- Manual dispatch

# Matrix Strategy
- chromium, firefox, webkit
- Parallel execution
- Fail-fast disabled
```

**Features:**
- Cross-browser testing
- Artifact collection (HTML reports, JSON results)
- Test result summaries
- Mobile testing (on main branch only)

### 2. Enhanced Workflow with Notifications (`saucedemo-tests-with-notifications.yml`)

Advanced workflow with comprehensive failure handling:

```yaml
# Additional Features
- Retry strategies for flaky tests
- Slack notifications
- Email notifications
- GitHub issue creation
- Deployment blocking
- Emergency override support
```

## Configuration

### Environment Variables

Set these in your GitHub repository secrets:

```bash
# Notification Settings
SLACK_WEBHOOK=https://hooks.slack.com/services/...
NOTIFICATION_EMAILS=qa-team@company.com,dev-team@company.com
DEFAULT_ASSIGNEES=qa-lead,dev-lead

# Emergency Override
EMERGENCY_APPROVERS=john.doe,jane.smith

# GitHub Token (for issue creation)
GITHUB_TOKEN=ghp_...
```

### CI Configuration (`config/ci-config.ts`)

```typescript
export const CI_CONFIG: CIConfig = {
  retryAttempts: 2,           // Retry failed tests
  retryDelay: 30,             // Seconds between retries
  failureThreshold: 0,        // 0% failure tolerance
  deploymentBlocking: true,   // Block deployment on failures
  artifactRetention: 30       // Days to keep artifacts
};
```

## Failure Handling

### 1. Retry Strategies

Tests are automatically retried based on failure type:

- **Network failures**: 3 attempts, 60s delay
- **Browser launch failures**: 2 attempts, 30s delay
- **Flaky tests**: 2 attempts, 10s delay
- **Infrastructure failures**: 3 attempts, 120s delay

### 2. Notification Channels

#### Slack Notifications
```typescript
{
  type: 'slack',
  enabled: true,
  config: {
    channel: '#qa-alerts',
    webhook: process.env.SLACK_WEBHOOK,
    mentionOnFailure: ['@qa-team', '@dev-team']
  }
}
```

#### Email Notifications
```typescript
{
  type: 'email',
  enabled: true,
  config: {
    recipients: ['qa-team@company.com'],
    subject: '🚨 Saucedemo Tests Failed'
  }
}
```

#### GitHub Issues
```typescript
{
  type: 'github-issue',
  enabled: true,
  config: {
    labels: ['test-failure', 'automated', 'bug'],
    assignees: ['qa-lead'],
    autoClose: true  // Close when tests pass
  }
}
```

### 3. Deployment Blocking

Deployments are automatically blocked when:

- Any test fails in production/staging environments
- Failure rate exceeds configured threshold
- Critical browsers fail (configurable)

```typescript
export const DEPLOYMENT_CONFIG = {
  blockingEnvironments: ['production', 'staging'],
  gracePeriod: 5,  // Minutes before blocking
  emergencyOverride: {
    enabled: true,
    requiresApproval: true,
    approvers: ['emergency-contact']
  }
};
```

## Usage

### Running Tests Locally

```bash
# Run all tests
npm test

# Run specific browser
npm run test:chromium
npm run test:firefox
npm run test:webkit

# Run with retry
npm run test -- --retries=2

# Generate reports
npm run test:report
```

### CI/CD Scripts

```bash
# Analyze test results for deployment
npm run ci:analyze-results

# Check deployment readiness
npm run ci:check-deployment

# Emergency override (requires approval)
npm run ci:emergency-override
```

### Manual Deployment Analysis

```bash
# Set environment and analyze
DEPLOYMENT_ENVIRONMENT=production npm run ci:analyze-results

# With custom results directory
TEST_RESULTS_DIR=./custom-reports npm run ci:analyze-results

# Emergency override
EMERGENCY_DEPLOYMENT_OVERRIDE=true \
EMERGENCY_APPROVER=john.doe \
npm run ci:analyze-results
```

## Artifacts

The CI/CD pipeline collects the following artifacts:

### Test Results
- `test-results-{browser}/` - Raw test results per browser
- `html-report-{browser}/` - HTML reports per browser
- `mobile-test-results/` - Mobile test results

### Reports
- `reports/test-results.json` - Machine-readable results
- `reports/junit-results.xml` - JUnit format for CI tools
- `reports/html-report/` - Interactive HTML report

### Screenshots & Videos
- Screenshots on test failure
- Video recordings (optional)
- Trace files for debugging

## Monitoring & Alerts

### GitHub Actions Summary

Each workflow run creates a summary showing:
- ✅/❌ Test status per browser
- 📊 Failure statistics
- 🔗 Links to detailed reports
- 📝 Deployment recommendations

### Slack Alerts

Automatic notifications include:
- 🚨 Test failure alerts with details
- ✅ Recovery notifications
- 📊 Daily/weekly summaries
- 🔗 Direct links to reports

### Email Reports

Detailed email reports with:
- Executive summary
- Browser-specific results
- Failed test details
- Action items and recommendations

## Troubleshooting

### Common Issues

1. **Browser Installation Failures**
   ```bash
   # Solution: Retry with specific browser
   npx playwright install --with-deps chromium
   ```

2. **Flaky Tests**
   ```bash
   # Solution: Increase retries
   npm test -- --retries=3
   ```

3. **Network Timeouts**
   ```bash
   # Solution: Increase timeout
   npm test -- --timeout=60000
   ```

### Emergency Procedures

1. **Emergency Deployment**
   ```bash
   # Override deployment blocking
   EMERGENCY_DEPLOYMENT_OVERRIDE=true \
   EMERGENCY_APPROVER=your-name \
   npm run ci:check-deployment
   ```

2. **Disable Notifications**
   ```bash
   # Temporarily disable in workflow
   # Set DISABLE_NOTIFICATIONS=true
   ```

3. **Skip Specific Browsers**
   ```bash
   # Run subset of browsers
   npm run test:chromium
   npm run test:firefox
   # Skip webkit if problematic
   ```

## Best Practices

### Test Organization
- Group related tests in suites
- Use descriptive test names
- Tag tests by priority/category
- Implement proper cleanup

### CI/CD Optimization
- Use parallel execution
- Cache dependencies
- Optimize artifact size
- Monitor execution time

### Failure Management
- Investigate failures promptly
- Fix flaky tests immediately
- Update test data regularly
- Monitor failure trends

### Security
- Protect sensitive credentials
- Use least-privilege access
- Audit notification channels
- Secure emergency overrides

## Support

For issues with the CI/CD setup:

1. Check GitHub Actions logs
2. Review test artifacts
3. Check notification channels
4. Contact the QA team
5. Create GitHub issue with `ci-cd` label

## References

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Playwright CI Documentation](https://playwright.dev/docs/ci)
- [Slack Webhook Setup](https://api.slack.com/messaging/webhooks)
- [Project Requirements](../requirements.md)
- [Design Document](../design.md)