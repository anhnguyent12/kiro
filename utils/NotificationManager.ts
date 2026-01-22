/**
 * Notification Manager for CI/CD failure handling
 * Handles sending notifications through various channels when tests fail
 */

import { CI_CONFIG, NOTIFICATION_TEMPLATES, NotificationChannel } from '@config/ci-config';

export interface NotificationData {
  repository: string;
  branch: string;
  commit: string;
  author: string;
  failedBrowsers: string[];
  actionUrl: string;
  timestamp: string;
  workflow?: string;
  runId?: string;
  htmlReportUrl?: string;
  jsonResultsUrl?: string;
  screenshotsUrl?: string;
}

export class NotificationManager {
  private config = CI_CONFIG;

  /**
   * Send failure notifications through all enabled channels
   */
  async sendFailureNotifications(data: NotificationData): Promise<void> {
    const enabledChannels = this.config.notificationChannels.filter(channel => channel.enabled);
    
    const notifications = enabledChannels.map(channel => 
      this.sendNotification(channel, 'failure', data)
    );
    
    await Promise.allSettled(notifications);
  }

  /**
   * Send success notifications (when tests recover)
   */
  async sendSuccessNotifications(data: NotificationData): Promise<void> {
    const enabledChannels = this.config.notificationChannels.filter(channel => channel.enabled);
    
    const notifications = enabledChannels.map(channel => 
      this.sendNotification(channel, 'success', data)
    );
    
    await Promise.allSettled(notifications);
  }

  /**
   * Send notification through specific channel
   */
  private async sendNotification(
    channel: NotificationChannel, 
    type: 'failure' | 'success', 
    data: NotificationData
  ): Promise<void> {
    try {
      switch (channel.type) {
        case 'slack':
          await this.sendSlackNotification(channel, type, data);
          break;
        case 'email':
          await this.sendEmailNotification(channel, type, data);
          break;
        case 'github-issue':
          if (type === 'failure') {
            await this.createGitHubIssue(channel, data);
          }
          break;
        default:
          console.warn(`Unknown notification channel type: ${channel.type}`);
      }
    } catch (error) {
      console.error(`Failed to send ${type} notification via ${channel.type}:`, error);
    }
  }

  /**
   * Send Slack notification
   */
  private async sendSlackNotification(
    channel: NotificationChannel, 
    type: 'failure' | 'success', 
    data: NotificationData
  ): Promise<void> {
    const webhook = channel.config.webhook;
    if (!webhook) {
      console.warn('Slack webhook not configured');
      return;
    }

    const template = NOTIFICATION_TEMPLATES.slack[type];
    const message = this.interpolateTemplate(template, {
      ...data,
      failedBrowsers: data.failedBrowsers.join(', '),
      mentions: channel.config.mentionOnFailure?.join(' ') || ''
    });

    const payload = {
      channel: channel.config.channel,
      text: message,
      username: 'Saucedemo Test Bot',
      icon_emoji: type === 'failure' ? ':x:' : ':white_check_mark:'
    };

    // In a real implementation, you would use fetch or axios to send to Slack
    console.log('Slack notification payload:', payload);
    
    // Simulated Slack API call
    // await fetch(webhook, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(payload)
    // });
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(
    channel: NotificationChannel, 
    type: 'failure' | 'success', 
    data: NotificationData
  ): Promise<void> {
    const recipients = channel.config.recipients;
    if (!recipients || recipients.length === 0) {
      console.warn('Email recipients not configured');
      return;
    }

    const template = NOTIFICATION_TEMPLATES.email[type];
    const emailContent = this.interpolateTemplate(template, {
      ...data,
      failedBrowsers: data.failedBrowsers.join(', ')
    });

    const emailData = {
      to: recipients,
      subject: channel.config.subject,
      body: emailContent,
      timestamp: data.timestamp
    };

    console.log('Email notification data:', emailData);
    
    // In a real implementation, you would integrate with an email service
    // like SendGrid, AWS SES, or similar
    // await emailService.send(emailData);
  }

  /**
   * Create GitHub issue for test failure
   */
  private async createGitHubIssue(
    channel: NotificationChannel, 
    data: NotificationData
  ): Promise<void> {
    const template = NOTIFICATION_TEMPLATES.githubIssue.failure;
    const issueBody = this.interpolateTemplate(template, {
      ...data,
      failedBrowsersList: data.failedBrowsers.map(browser => `- ${browser}`).join('\n')
    });

    const issueData = {
      title: `🚨 Test Failure on ${data.branch} branch`,
      body: issueBody,
      labels: channel.config.labels || [],
      assignees: channel.config.assignees || []
    };

    console.log('GitHub issue data:', issueData);
    
    // In a real implementation, you would use GitHub API
    // const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
    // await octokit.rest.issues.create({
    //   owner: 'your-org',
    //   repo: 'your-repo',
    //   ...issueData
    // });
  }

  /**
   * Interpolate template with data
   */
  private interpolateTemplate(template: string, data: Record<string, any>): string {
    return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return data[key] || match;
    });
  }

  /**
   * Check if deployment should be blocked based on test results
   */
  shouldBlockDeployment(failedBrowsers: string[], totalBrowsers: number): boolean {
    if (!this.config.deploymentBlocking) {
      return false;
    }

    const failureRate = (failedBrowsers.length / totalBrowsers) * 100;
    return failureRate > this.config.failureThreshold;
  }

  /**
   * Get retry configuration for specific failure type
   */
  getRetryConfig(failureType: 'network' | 'browser' | 'flaky' | 'infrastructure') {
    const retryConfigs = {
      network: { attempts: 3, delay: 60 },
      browser: { attempts: 2, delay: 30 },
      flaky: { attempts: 2, delay: 10 },
      infrastructure: { attempts: 3, delay: 120 }
    };

    return retryConfigs[failureType] || { attempts: 1, delay: 0 };
  }

  /**
   * Generate test failure summary
   */
  generateFailureSummary(failedBrowsers: string[], testResults: any[]): string {
    const summary = [
      '# Test Failure Summary',
      '',
      `**Failed Browsers:** ${failedBrowsers.join(', ')}`,
      `**Total Failed Tests:** ${testResults.filter(r => r.status === 'failed').length}`,
      `**Timestamp:** ${new Date().toISOString()}`,
      '',
      '## Failed Tests by Browser:',
      ''
    ];

    failedBrowsers.forEach(browser => {
      const browserFailures = testResults.filter(r => 
        r.browser === browser && r.status === 'failed'
      );
      
      summary.push(`### ${browser}`);
      browserFailures.forEach(failure => {
        summary.push(`- ${failure.testName}: ${failure.error || 'Unknown error'}`);
      });
      summary.push('');
    });

    return summary.join('\n');
  }
}