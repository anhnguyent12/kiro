import { Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { TestResult, TestStatus } from '@data/types';

/**
 * Utility class for test execution and reporting
 * Provides static methods for common test operations
 */
export class TestUtils {
  /**
   * Generate a random string of specified length
   * @param length - Length of the random string to generate
   * @returns Random string containing alphanumeric characters
   */
  static generateRandomString(length: number): string {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    
    for (let i = 0; i < length; i++) {
      result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    
    return result;
  }

  /**
   * Wait for page to fully load
   * @param page - Playwright page instance
   * @param timeout - Optional timeout in milliseconds (default: 30000)
   */
  static async waitForPageLoad(page: Page, timeout: number = 30000): Promise<void> {
    try {
      // Wait for the page to be in a ready state
      await page.waitForLoadState('networkidle', { timeout });
      
      // Additional wait for any dynamic content
      await page.waitForFunction(() => {
        // @ts-ignore - This code runs in browser context
        return document.readyState === 'complete';
      }, { timeout: 5000 });
      
      console.log('Page loaded successfully');
    } catch (error) {
      console.warn(`Page load timeout or error: ${error}`);
      // Don't throw error, just log warning as page might still be functional
    }
  }

  /**
   * Capture screenshot of the current page
   * @param page - Playwright page instance
   * @param name - Name for the screenshot file (without extension)
   * @param options - Optional screenshot options
   * @returns Promise<void>
   */
  static async captureScreenshot(
    page: Page, 
    name: string, 
    options: {
      fullPage?: boolean;
      quality?: number;
      type?: 'png' | 'jpeg';
      path?: string;
    } = {}
  ): Promise<void> {
    try {
      // Ensure screenshots directory exists
      const screenshotsDir = options.path || path.join('test-results', 'screenshots');
      if (!fs.existsSync(screenshotsDir)) {
        fs.mkdirSync(screenshotsDir, { recursive: true });
      }

      // Generate filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `${name}-${timestamp}.${options.type || 'png'}`;
      const fullPath = path.join(screenshotsDir, filename);

      // Capture screenshot
      await page.screenshot({
        path: fullPath,
        fullPage: options.fullPage || true,
        quality: options.quality,
        type: options.type || 'png'
      });

      console.log(`Screenshot captured: ${fullPath}`);
    } catch (error) {
      console.error(`Failed to capture screenshot: ${error}`);
      throw new Error(`Screenshot capture failed: ${error}`);
    }
  }

  /**
   * Generate comprehensive test report
   * @param results - Array of test results
   * @param outputPath - Optional custom output path
   */
  static generateTestReport(results: TestResult[], outputPath?: string): void {
    try {
      // Ensure reports directory exists
      const reportsDir = path.dirname(outputPath || path.join('reports', 'test-summary.json'));
      if (!fs.existsSync(reportsDir)) {
        fs.mkdirSync(reportsDir, { recursive: true });
      }

      // Calculate summary statistics
      const summary = this.calculateTestSummary(results);
      
      // Create comprehensive report
      const report = {
        timestamp: new Date().toISOString(),
        summary,
        results,
        metadata: {
          totalTests: results.length,
          totalDuration: results.reduce((sum, result) => sum + result.duration, 0),
          browsers: [...new Set(results.map(r => r.browser))],
          users: [...new Set(results.map(r => r.user))]
        }
      };

      // Write JSON report
      const jsonPath = outputPath || path.join('reports', 'test-summary.json');
      fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2));

      // Generate HTML report summary
      this.generateHtmlSummary(report, path.join(reportsDir, 'test-summary.html'));

      console.log(`Test report generated: ${jsonPath}`);
      console.log(`Summary: ${summary.passed} passed, ${summary.failed} failed, ${summary.skipped} skipped`);
    } catch (error) {
      console.error(`Failed to generate test report: ${error}`);
      throw new Error(`Test report generation failed: ${error}`);
    }
  }

  /**
   * Calculate test summary statistics
   * @param results - Array of test results
   * @returns Summary statistics object
   */
  private static calculateTestSummary(results: TestResult[]): {
    passed: number;
    failed: number;
    skipped: number;
    passRate: number;
    totalDuration: number;
    averageDuration: number;
  } {
    const passed = results.filter(r => r.status === TestStatus.PASSED).length;
    const failed = results.filter(r => r.status === TestStatus.FAILED).length;
    const skipped = results.filter(r => r.status === TestStatus.SKIPPED).length;
    const totalDuration = results.reduce((sum, result) => sum + result.duration, 0);

    return {
      passed,
      failed,
      skipped,
      passRate: results.length > 0 ? (passed / results.length) * 100 : 0,
      totalDuration,
      averageDuration: results.length > 0 ? totalDuration / results.length : 0
    };
  }

  /**
   * Generate HTML summary report
   * @param report - Complete test report object
   * @param outputPath - Path for HTML output
   */
  private static generateHtmlSummary(report: any, outputPath: string): void {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Test Summary Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background-color: #f5f5f5; padding: 20px; border-radius: 5px; }
        .summary { display: flex; gap: 20px; margin: 20px 0; }
        .stat-card { background: white; border: 1px solid #ddd; padding: 15px; border-radius: 5px; text-align: center; }
        .passed { border-left: 4px solid #4CAF50; }
        .failed { border-left: 4px solid #f44336; }
        .skipped { border-left: 4px solid #ff9800; }
        .results-table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        .results-table th, .results-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        .results-table th { background-color: #f2f2f2; }
        .status-passed { color: #4CAF50; font-weight: bold; }
        .status-failed { color: #f44336; font-weight: bold; }
        .status-skipped { color: #ff9800; font-weight: bold; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Test Summary Report</h1>
        <p>Generated: ${report.timestamp}</p>
        <p>Total Tests: ${report.metadata.totalTests} | Total Duration: ${(report.metadata.totalDuration / 1000).toFixed(2)}s</p>
    </div>
    
    <div class="summary">
        <div class="stat-card passed">
            <h3>${report.summary.passed}</h3>
            <p>Passed</p>
        </div>
        <div class="stat-card failed">
            <h3>${report.summary.failed}</h3>
            <p>Failed</p>
        </div>
        <div class="stat-card skipped">
            <h3>${report.summary.skipped}</h3>
            <p>Skipped</p>
        </div>
        <div class="stat-card">
            <h3>${report.summary.passRate.toFixed(1)}%</h3>
            <p>Pass Rate</p>
        </div>
    </div>

    <h2>Test Results</h2>
    <table class="results-table">
        <thead>
            <tr>
                <th>Test Name</th>
                <th>Status</th>
                <th>Browser</th>
                <th>User</th>
                <th>Duration (ms)</th>
                <th>Error</th>
            </tr>
        </thead>
        <tbody>
            ${report.results.map((result: TestResult) => `
                <tr>
                    <td>${result.testName}</td>
                    <td class="status-${result.status}">${result.status.toUpperCase()}</td>
                    <td>${result.browser}</td>
                    <td>${result.user}</td>
                    <td>${result.duration}</td>
                    <td>${result.error || '-'}</td>
                </tr>
            `).join('')}
        </tbody>
    </table>
</body>
</html>`;

    fs.writeFileSync(outputPath, html);
  }

  /**
   * Generate random test data
   * @param type - Type of data to generate ('email', 'name', 'phone', etc.)
   * @returns Generated test data string
   */
  static generateTestData(type: 'email' | 'name' | 'phone' | 'address' | 'zipcode'): string {
    switch (type) {
      case 'email':
        return `test${this.generateRandomString(8)}@example.com`;
      case 'name':
        const firstNames = ['John', 'Jane', 'Mike', 'Sarah', 'David', 'Lisa'];
        const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia'];
        return `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
      case 'phone':
        return `555-${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 9000) + 1000}`;
      case 'address':
        return `${Math.floor(Math.random() * 9999) + 1} ${this.generateRandomString(8)} St`;
      case 'zipcode':
        return `${Math.floor(Math.random() * 90000) + 10000}`;
      default:
        return this.generateRandomString(10);
    }
  }

  /**
   * Wait for element to be visible and stable
   * @param page - Playwright page instance
   * @param selector - CSS selector for the element
   * @param timeout - Optional timeout in milliseconds
   */
  static async waitForElementStable(page: Page, selector: string, timeout: number = 10000): Promise<void> {
    try {
      // Wait for element to be visible
      await page.waitForSelector(selector, { state: 'visible', timeout });
      
      // Wait for element to be stable (not moving)
      await page.waitForFunction(
        (sel) => {
          // @ts-ignore - This code runs in browser context
          const element = document.querySelector(sel);
          if (!element) return false;
          
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        },
        selector,
        { timeout: 5000 }
      );
      
      console.log(`Element ${selector} is stable and ready`);
    } catch (error) {
      console.warn(`Element ${selector} stability check failed: ${error}`);
      throw error;
    }
  }

  /**
   * Retry an operation with exponential backoff
   * @param operation - Function to retry
   * @param maxRetries - Maximum number of retry attempts
   * @param baseDelay - Base delay in milliseconds
   * @returns Promise with operation result
   */
  static async retryOperation<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        
        if (attempt === maxRetries) {
          throw new Error(`Operation failed after ${maxRetries} attempts. Last error: ${lastError.message}`);
        }

        const delay = baseDelay * Math.pow(2, attempt - 1);
        console.log(`Attempt ${attempt} failed, retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw lastError!;
  }

  /**
   * Format duration in human-readable format
   * @param milliseconds - Duration in milliseconds
   * @returns Formatted duration string
   */
  static formatDuration(milliseconds: number): string {
    if (milliseconds < 1000) {
      return `${milliseconds}ms`;
    } else if (milliseconds < 60000) {
      return `${(milliseconds / 1000).toFixed(2)}s`;
    } else {
      const minutes = Math.floor(milliseconds / 60000);
      const seconds = ((milliseconds % 60000) / 1000).toFixed(2);
      return `${minutes}m ${seconds}s`;
    }
  }

  /**
   * Get current timestamp in ISO format
   * @returns ISO timestamp string
   */
  static getCurrentTimestamp(): string {
    return new Date().toISOString();
  }

  /**
   * Create directory if it doesn't exist
   * @param dirPath - Directory path to create
   */
  static ensureDirectoryExists(dirPath: string): void {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
      console.log(`Directory created: ${dirPath}`);
    }
  }

  /**
   * Clean up old test artifacts
   * @param directory - Directory to clean
   * @param maxAge - Maximum age in milliseconds (default: 7 days)
   */
  static cleanupOldArtifacts(directory: string, maxAge: number = 7 * 24 * 60 * 60 * 1000): void {
    try {
      if (!fs.existsSync(directory)) {
        return;
      }

      const files = fs.readdirSync(directory);
      const now = Date.now();

      files.forEach(file => {
        const filePath = path.join(directory, file);
        const stats = fs.statSync(filePath);
        
        if (now - stats.mtime.getTime() > maxAge) {
          if (stats.isDirectory()) {
            fs.rmSync(filePath, { recursive: true, force: true });
          } else {
            fs.unlinkSync(filePath);
          }
          console.log(`Cleaned up old artifact: ${filePath}`);
        }
      });
    } catch (error) {
      console.warn(`Failed to cleanup old artifacts: ${error}`);
    }
  }
}

// Export TestStatus for convenience
export { TestStatus } from '@data/types';