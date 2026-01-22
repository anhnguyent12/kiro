import { Page } from '@playwright/test';

/**
 * Performance measurement utilities for specialized user testing
 * Provides methods to measure page load times, interaction delays, and performance metrics
 */
export class PerformanceUtils {
  
  /**
   * Measure page load time
   * @param page - Playwright page instance
   * @param url - URL to navigate to and measure
   * @returns Promise<PerformanceMetrics> - Performance metrics for the page load
   */
  static async measurePageLoadTime(page: Page, url?: string): Promise<PerformanceMetrics> {
    const startTime = Date.now();
    
    try {
      if (url) {
        await page.goto(url);
      }
      
      // Wait for page to be fully loaded
      await page.waitForLoadState('networkidle');
      
      const endTime = Date.now();
      const loadTime = endTime - startTime;
      
      // Get additional performance metrics from browser
      const performanceMetrics = await page.evaluate(() => {
        const navigation = (performance as any).getEntriesByType('navigation')[0] as any;
        return {
          domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
          loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
          firstPaint: (performance as any).getEntriesByName('first-paint')[0]?.startTime || 0,
          firstContentfulPaint: (performance as any).getEntriesByName('first-contentful-paint')[0]?.startTime || 0,
          domInteractive: navigation.domInteractive - navigation.navigationStart,
          domComplete: navigation.domComplete - navigation.navigationStart
        };
      });
      
      return {
        totalLoadTime: loadTime,
        domContentLoaded: performanceMetrics.domContentLoaded,
        loadComplete: performanceMetrics.loadComplete,
        firstPaint: performanceMetrics.firstPaint,
        firstContentfulPaint: performanceMetrics.firstContentfulPaint,
        domInteractive: performanceMetrics.domInteractive,
        domComplete: performanceMetrics.domComplete,
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      throw new Error(`Failed to measure page load time: ${error}`);
    }
  }

  /**
   * Measure interaction response time (e.g., button click to response)
   * @param page - Playwright page instance
   * @param action - Function that performs the interaction
   * @param waitForSelector - Optional selector to wait for after action
   * @returns Promise<number> - Response time in milliseconds
   */
  static async measureInteractionTime(
    page: Page, 
    action: () => Promise<void>,
    waitForSelector?: string
  ): Promise<number> {
    const startTime = Date.now();
    
    try {
      await action();
      
      if (waitForSelector) {
        await page.waitForSelector(waitForSelector, { timeout: 30000 });
      } else {
        // Default wait for network idle
        await page.waitForLoadState('networkidle', { timeout: 30000 });
      }
      
      const endTime = Date.now();
      return endTime - startTime;
      
    } catch (error) {
      throw new Error(`Failed to measure interaction time: ${error}`);
    }
  }

  /**
   * Measure login performance for a specific user
   * @param page - Playwright page instance
   * @param username - Username to login with
   * @param password - Password to login with
   * @param loginUrl - URL of the login page
   * @returns Promise<LoginPerformanceMetrics> - Login performance metrics
   */
  static async measureLoginPerformance(
    page: Page,
    username: string,
    password: string,
    loginUrl: string = 'https://www.saucedemo.com'
  ): Promise<LoginPerformanceMetrics> {
    const startTime = Date.now();
    
    try {
      // Measure page load time
      const pageLoadMetrics = await this.measurePageLoadTime(page, loginUrl);
      
      // Measure form interaction time
      const formFillStartTime = Date.now();
      await page.fill('[data-test="username"]', username);
      await page.fill('[data-test="password"]', password);
      const formFillTime = Date.now() - formFillStartTime;
      
      // Measure login submission time
      const loginSubmissionTime = await this.measureInteractionTime(
        page,
        async () => {
          await page.click('[data-test="login-button"]');
        },
        '.inventory_list, [data-test="error"]' // Wait for either success or error
      );
      
      const totalTime = Date.now() - startTime;
      
      // Check if login was successful
      const isSuccess = await page.locator('.inventory_list').isVisible().catch(() => false);
      const hasError = await page.locator('[data-test="error"]').isVisible().catch(() => false);
      
      return {
        username,
        totalTime,
        pageLoadMetrics,
        formFillTime,
        loginSubmissionTime,
        isSuccess,
        hasError,
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      throw new Error(`Failed to measure login performance: ${error}`);
    }
  }

  /**
   * Measure multiple interactions and calculate statistics
   * @param measurements - Array of measurement values in milliseconds
   * @returns PerformanceStatistics - Statistical analysis of measurements
   */
  static calculatePerformanceStatistics(measurements: number[]): PerformanceStatistics {
    if (measurements.length === 0) {
      throw new Error('No measurements provided');
    }
    
    const sorted = [...measurements].sort((a, b) => a - b);
    const sum = measurements.reduce((acc, val) => acc + val, 0);
    
    return {
      count: measurements.length,
      min: Math.min(...measurements),
      max: Math.max(...measurements),
      average: sum / measurements.length,
      median: sorted.length % 2 === 0 
        ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
        : sorted[Math.floor(sorted.length / 2)],
      p95: sorted[Math.floor(sorted.length * 0.95)],
      p99: sorted[Math.floor(sorted.length * 0.99)],
      standardDeviation: Math.sqrt(
        measurements.reduce((acc, val) => acc + Math.pow(val - (sum / measurements.length), 2), 0) / measurements.length
      )
    };
  }

  /**
   * Check if performance meets expected thresholds
   * @param metrics - Performance metrics to check
   * @param thresholds - Performance thresholds to compare against
   * @returns PerformanceAssessment - Assessment results
   */
  static assessPerformance(
    metrics: PerformanceMetrics | LoginPerformanceMetrics,
    thresholds: PerformanceThresholds
  ): PerformanceAssessment {
    const issues: string[] = [];
    const warnings: string[] = [];
    
    // Check total load time
    const totalTime = 'totalLoadTime' in metrics ? metrics.totalLoadTime : metrics.totalTime;
    
    if (totalTime > thresholds.critical.totalTime) {
      issues.push(`Total time ${totalTime}ms exceeds critical threshold ${thresholds.critical.totalTime}ms`);
    } else if (totalTime > thresholds.warning.totalTime) {
      warnings.push(`Total time ${totalTime}ms exceeds warning threshold ${thresholds.warning.totalTime}ms`);
    }
    
    // Check DOM content loaded time (if available)
    if ('domContentLoaded' in metrics && metrics.domContentLoaded > thresholds.critical.domContentLoaded) {
      issues.push(`DOM content loaded time ${metrics.domContentLoaded}ms exceeds critical threshold`);
    }
    
    // Check first contentful paint (if available)
    if ('firstContentfulPaint' in metrics && metrics.firstContentfulPaint > thresholds.critical.firstContentfulPaint) {
      issues.push(`First contentful paint ${metrics.firstContentfulPaint}ms exceeds critical threshold`);
    }
    
    return {
      isAcceptable: issues.length === 0,
      hasWarnings: warnings.length > 0,
      issues,
      warnings,
      overallRating: issues.length > 0 ? 'poor' : warnings.length > 0 ? 'fair' : 'good'
    };
  }

  /**
   * Get default performance thresholds for different user types
   * @param userType - Type of user (standard, problem, performance_glitch)
   * @returns PerformanceThresholds - Default thresholds for the user type
   */
  static getDefaultThresholds(userType: 'standard' | 'problem' | 'performance_glitch'): PerformanceThresholds {
    const baseThresholds = {
      warning: {
        totalTime: 3000,
        domContentLoaded: 1500,
        firstContentfulPaint: 2000
      },
      critical: {
        totalTime: 5000,
        domContentLoaded: 3000,
        firstContentfulPaint: 4000
      }
    };
    
    // Adjust thresholds based on user type
    switch (userType) {
      case 'performance_glitch':
        // Performance glitch user is expected to be slower
        return {
          warning: {
            totalTime: baseThresholds.warning.totalTime * 2,
            domContentLoaded: baseThresholds.warning.domContentLoaded * 2,
            firstContentfulPaint: baseThresholds.warning.firstContentfulPaint * 2
          },
          critical: {
            totalTime: baseThresholds.critical.totalTime * 2,
            domContentLoaded: baseThresholds.critical.domContentLoaded * 2,
            firstContentfulPaint: baseThresholds.critical.firstContentfulPaint * 2
          }
        };
      case 'problem':
        // Problem user might have some performance issues
        return {
          warning: {
            totalTime: baseThresholds.warning.totalTime * 1.5,
            domContentLoaded: baseThresholds.warning.domContentLoaded * 1.5,
            firstContentfulPaint: baseThresholds.warning.firstContentfulPaint * 1.5
          },
          critical: {
            totalTime: baseThresholds.critical.totalTime * 1.5,
            domContentLoaded: baseThresholds.critical.domContentLoaded * 1.5,
            firstContentfulPaint: baseThresholds.critical.firstContentfulPaint * 1.5
          }
        };
      default:
        return baseThresholds;
    }
  }

  /**
   * Format performance metrics for reporting
   * @param metrics - Performance metrics to format
   * @returns string - Formatted metrics report
   */
  static formatMetricsReport(metrics: PerformanceMetrics | LoginPerformanceMetrics): string {
    if ('username' in metrics) {
      // Login performance metrics
      return `
Login Performance Report for ${metrics.username}:
- Total Time: ${metrics.totalTime}ms
- Page Load Time: ${metrics.pageLoadMetrics.totalLoadTime}ms
- Form Fill Time: ${metrics.formFillTime}ms
- Login Submission Time: ${metrics.loginSubmissionTime}ms
- Success: ${metrics.isSuccess}
- Has Error: ${metrics.hasError}
- DOM Content Loaded: ${metrics.pageLoadMetrics.domContentLoaded}ms
- First Contentful Paint: ${metrics.pageLoadMetrics.firstContentfulPaint}ms
- Timestamp: ${metrics.timestamp}
      `.trim();
    } else {
      // General performance metrics
      return `
Performance Report:
- Total Load Time: ${metrics.totalLoadTime}ms
- DOM Content Loaded: ${metrics.domContentLoaded}ms
- Load Complete: ${metrics.loadComplete}ms
- First Paint: ${metrics.firstPaint}ms
- First Contentful Paint: ${metrics.firstContentfulPaint}ms
- DOM Interactive: ${metrics.domInteractive}ms
- DOM Complete: ${metrics.domComplete}ms
- Timestamp: ${metrics.timestamp}
      `.trim();
    }
  }
}

// Type definitions for performance measurement
export interface PerformanceMetrics {
  totalLoadTime: number;
  domContentLoaded: number;
  loadComplete: number;
  firstPaint: number;
  firstContentfulPaint: number;
  domInteractive: number;
  domComplete: number;
  timestamp: string;
}

export interface LoginPerformanceMetrics {
  username: string;
  totalTime: number;
  pageLoadMetrics: PerformanceMetrics;
  formFillTime: number;
  loginSubmissionTime: number;
  isSuccess: boolean;
  hasError: boolean;
  timestamp: string;
}

export interface PerformanceStatistics {
  count: number;
  min: number;
  max: number;
  average: number;
  median: number;
  p95: number;
  p99: number;
  standardDeviation: number;
}

export interface PerformanceThresholds {
  warning: {
    totalTime: number;
    domContentLoaded: number;
    firstContentfulPaint: number;
  };
  critical: {
    totalTime: number;
    domContentLoaded: number;
    firstContentfulPaint: number;
  };
}

export interface PerformanceAssessment {
  isAcceptable: boolean;
  hasWarnings: boolean;
  issues: string[];
  warnings: string[];
  overallRating: 'good' | 'fair' | 'poor';
}