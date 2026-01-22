/**
 * Advanced Test Reporter for enhanced HTML and JSON reporting
 * Implements requirement 8.1 - detailed HTML reports with screenshots
 * Implements requirement 8.4 - automatic screenshot capture on failures
 */

import * as fs from 'fs';
import * as path from 'path';
import { TestResult, TestStatus } from '@data/types';

export interface ReportConfig {
  outputDir: string;
  includeScreenshots: boolean;
  includeVideos: boolean;
  generateHtml: boolean;
  generateJson: boolean;
  generateJunit: boolean;
  customCss?: string;
  customJs?: string;
}

export interface TestSuite {
  name: string;
  tests: TestResult[];
  duration: number;
  status: 'passed' | 'failed' | 'mixed';
}

export interface DetailedTestReport {
  timestamp: string;
  summary: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    passRate: number;
    totalDuration: number;
    averageDuration: number;
  };
  suites: TestSuite[];
  browsers: string[];
  users: string[];
  environment: {
    os: string;
    node: string;
    playwright: string;
    ci: boolean;
  };
  artifacts: {
    screenshots: string[];
    videos: string[];
    traces: string[];
  };
}

export class AdvancedReporter {
  private config: ReportConfig;

  constructor(config: Partial<ReportConfig> = {}) {
    this.config = {
      outputDir: 'reports',
      includeScreenshots: true,
      includeVideos: true,
      generateHtml: true,
      generateJson: true,
      generateJunit: false,
      ...config
    };

    this.ensureOutputDirectory();
  }

  /**
   * Generate comprehensive test report with enhanced features
   */
  async generateReport(testResults: TestResult[]): Promise<DetailedTestReport> {
    console.log('🔄 Generating advanced test report...');

    const report = await this.createDetailedReport(testResults);

    if (this.config.generateJson) {
      await this.generateJsonReport(report);
    }

    if (this.config.generateHtml) {
      await this.generateEnhancedHtmlReport(report);
    }

    if (this.config.generateJunit) {
      await this.generateJunitReport(testResults);
    }

    console.log('✅ Advanced test report generated successfully');
    return report;
  }

  /**
   * Create detailed report structure
   */
  private async createDetailedReport(testResults: TestResult[]): Promise<DetailedTestReport> {
    const summary = this.calculateSummary(testResults);
    const suites = this.groupTestsBySuite(testResults);
    const artifacts = await this.collectArtifacts();

    return {
      timestamp: new Date().toISOString(),
      summary,
      suites,
      browsers: [...new Set(testResults.map(r => r.browser))],
      users: [...new Set(testResults.map(r => r.user))],
      environment: {
        os: process.platform,
        node: process.version,
        playwright: this.getPlaywrightVersion(),
        ci: !!process.env.CI
      },
      artifacts
    };
  }

  /**
   * Ensure output directory exists
   */
  private ensureOutputDirectory(): void {
    if (!fs.existsSync(this.config.outputDir)) {
      fs.mkdirSync(this.config.outputDir, { recursive: true });
    }

    // Create subdirectories for different report types
    const subdirs = ['html', 'json', 'screenshots', 'videos', 'traces'];
    subdirs.forEach(subdir => {
      const dirPath = path.join(this.config.outputDir, subdir);
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }
    });
  }

  /**
   * Calculate test summary statistics
   */
  private calculateSummary(testResults: TestResult[]) {
    const total = testResults.length;
    const passed = testResults.filter(r => r.status === TestStatus.PASSED).length;
    const failed = testResults.filter(r => r.status === TestStatus.FAILED).length;
    const skipped = testResults.filter(r => r.status === TestStatus.SKIPPED).length;
    const totalDuration = testResults.reduce((sum, r) => sum + r.duration, 0);

    return {
      total,
      passed,
      failed,
      skipped,
      passRate: total > 0 ? Math.round((passed / total) * 100 * 100) / 100 : 0,
      totalDuration,
      averageDuration: total > 0 ? Math.round(totalDuration / total) : 0
    };
  }

  /**
   * Group tests by suite name
   */
  private groupTestsBySuite(testResults: TestResult[]): TestSuite[] {
    const suiteMap = new Map<string, TestResult[]>();

    testResults.forEach(result => {
      const suiteName = this.extractSuiteName(result.testName);
      if (!suiteMap.has(suiteName)) {
        suiteMap.set(suiteName, []);
      }
      suiteMap.get(suiteName)!.push(result);
    });

    return Array.from(suiteMap.entries()).map(([name, tests]) => {
      const duration = tests.reduce((sum, test) => sum + test.duration, 0);
      const hasFailures = tests.some(test => test.status === TestStatus.FAILED);
      const hasPassed = tests.some(test => test.status === TestStatus.PASSED);
      
      let status: 'passed' | 'failed' | 'mixed';
      if (hasFailures && hasPassed) {
        status = 'mixed';
      } else if (hasFailures) {
        status = 'failed';
      } else {
        status = 'passed';
      }

      return { name, tests, duration, status };
    });
  }

  /**
   * Extract suite name from test name
   */
  private extractSuiteName(testName: string): string {
    // Extract suite name from test name patterns like "Feature: saucedemo-automation, Property X: ..."
    if (testName.includes('Feature:')) {
      const match = testName.match(/Feature:\s*([^,]+)/);
      return match ? match[1].trim() : 'Unknown Suite';
    }
    
    // Fallback to first part of test name
    const parts = testName.split(' - ');
    return parts.length > 1 ? parts[0] : 'General Tests';
  }

  /**
   * Collect test artifacts (screenshots, videos, traces)
   */
  private async collectArtifacts(): Promise<{ screenshots: string[]; videos: string[]; traces: string[] }> {
    const artifacts = {
      screenshots: [] as string[],
      videos: [] as string[],
      traces: [] as string[]
    };

    try {
      // Look for artifacts in test-results directory
      const testResultsDir = 'test-results';
      if (fs.existsSync(testResultsDir)) {
        const files = this.getAllFiles(testResultsDir);
        
        artifacts.screenshots = files.filter(f => f.endsWith('.png') || f.endsWith('.jpg'));
        artifacts.videos = files.filter(f => f.endsWith('.webm') || f.endsWith('.mp4'));
        artifacts.traces = files.filter(f => f.endsWith('.zip') && f.includes('trace'));
      }
    } catch (error) {
      console.warn('Warning: Could not collect artifacts:', error);
    }

    return artifacts;
  }

  /**
   * Get all files recursively from a directory
   */
  private getAllFiles(dirPath: string): string[] {
    const files: string[] = [];
    
    try {
      const items = fs.readdirSync(dirPath);
      
      for (const item of items) {
        const fullPath = path.join(dirPath, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory()) {
          files.push(...this.getAllFiles(fullPath));
        } else {
          files.push(fullPath);
        }
      }
    } catch (error) {
      // Ignore errors for individual files/directories
    }
    
    return files;
  }

  /**
   * Generate enhanced JSON report
   */
  private async generateJsonReport(report: DetailedTestReport): Promise<void> {
    const jsonPath = path.join(this.config.outputDir, 'advanced-test-report.json');
    
    try {
      const jsonContent = JSON.stringify(report, null, 2);
      fs.writeFileSync(jsonPath, jsonContent, 'utf8');
      console.log(`📄 JSON report generated: ${jsonPath}`);
    } catch (error) {
      console.error('Error generating JSON report:', error);
      throw error;
    }
  }

  /**
   * Generate enhanced HTML report with screenshots and interactive features
   */
  private async generateEnhancedHtmlReport(report: DetailedTestReport): Promise<void> {
    const htmlPath = path.join(this.config.outputDir, 'advanced-test-report.html');
    
    try {
      const htmlContent = this.generateHtmlContent(report);
      fs.writeFileSync(htmlPath, htmlContent, 'utf8');
      console.log(`🌐 HTML report generated: ${htmlPath}`);
    } catch (error) {
      console.error('Error generating HTML report:', error);
      throw error;
    }
  }

  /**
   * Generate HTML content for the report
   */
  private generateHtmlContent(report: DetailedTestReport): string {
    const customCss = this.config.customCss || this.getDefaultCss();
    const customJs = this.config.customJs || this.getDefaultJs();

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Advanced Test Report - Saucedemo Automation</title>
    <style>${customCss}</style>
</head>
<body>
    <div class="container">
        <header class="header">
            <h1>🧪 Advanced Test Report</h1>
            <div class="report-meta">
                <span class="timestamp">Generated: ${new Date(report.timestamp).toLocaleString()}</span>
                <span class="environment">Environment: ${report.environment.os} | Node: ${report.environment.node}</span>
            </div>
        </header>

        <section class="summary">
            <h2>📊 Test Summary</h2>
            <div class="summary-cards">
                <div class="card total">
                    <div class="card-value">${report.summary.total}</div>
                    <div class="card-label">Total Tests</div>
                </div>
                <div class="card passed">
                    <div class="card-value">${report.summary.passed}</div>
                    <div class="card-label">Passed</div>
                </div>
                <div class="card failed">
                    <div class="card-value">${report.summary.failed}</div>
                    <div class="card-label">Failed</div>
                </div>
                <div class="card skipped">
                    <div class="card-value">${report.summary.skipped}</div>
                    <div class="card-label">Skipped</div>
                </div>
                <div class="card pass-rate">
                    <div class="card-value">${report.summary.passRate}%</div>
                    <div class="card-label">Pass Rate</div>
                </div>
                <div class="card duration">
                    <div class="card-value">${Math.round(report.summary.totalDuration / 1000)}s</div>
                    <div class="card-label">Total Duration</div>
                </div>
            </div>
        </section>

        <section class="filters">
            <h2>🔍 Filters</h2>
            <div class="filter-controls">
                <div class="filter-group">
                    <label>Browser:</label>
                    <select id="browserFilter">
                        <option value="">All Browsers</option>
                        ${report.browsers.map(browser => `<option value="${browser}">${browser}</option>`).join('')}
                    </select>
                </div>
                <div class="filter-group">
                    <label>User:</label>
                    <select id="userFilter">
                        <option value="">All Users</option>
                        ${report.users.map(user => `<option value="${user}">${user}</option>`).join('')}
                    </select>
                </div>
                <div class="filter-group">
                    <label>Status:</label>
                    <select id="statusFilter">
                        <option value="">All Status</option>
                        <option value="passed">Passed</option>
                        <option value="failed">Failed</option>
                        <option value="skipped">Skipped</option>
                    </select>
                </div>
            </div>
        </section>

        <section class="test-suites">
            <h2>📋 Test Suites</h2>
            ${report.suites.map(suite => this.generateSuiteHtml(suite)).join('')}
        </section>

        <section class="artifacts">
            <h2>📎 Test Artifacts</h2>
            <div class="artifacts-grid">
                <div class="artifact-group">
                    <h3>Screenshots (${report.artifacts.screenshots.length})</h3>
                    <div class="artifact-list">
                        ${report.artifacts.screenshots.map(screenshot => 
                            `<div class="artifact-item">
                                <a href="${screenshot}" target="_blank">${path.basename(screenshot)}</a>
                            </div>`
                        ).join('')}
                    </div>
                </div>
                <div class="artifact-group">
                    <h3>Videos (${report.artifacts.videos.length})</h3>
                    <div class="artifact-list">
                        ${report.artifacts.videos.map(video => 
                            `<div class="artifact-item">
                                <a href="${video}" target="_blank">${path.basename(video)}</a>
                            </div>`
                        ).join('')}
                    </div>
                </div>
                <div class="artifact-group">
                    <h3>Traces (${report.artifacts.traces.length})</h3>
                    <div class="artifact-list">
                        ${report.artifacts.traces.map(trace => 
                            `<div class="artifact-item">
                                <a href="${trace}" target="_blank">${path.basename(trace)}</a>
                            </div>`
                        ).join('')}
                    </div>
                </div>
            </div>
        </section>
    </div>

    <script>${customJs}</script>
</body>
</html>`;
  }

  /**
   * Generate HTML for a test suite
   */
  private generateSuiteHtml(suite: TestSuite): string {
    const statusClass = suite.status === 'passed' ? 'suite-passed' : 
                       suite.status === 'failed' ? 'suite-failed' : 'suite-mixed';

    return `
        <div class="test-suite ${statusClass}">
            <div class="suite-header" onclick="toggleSuite('${suite.name}')">
                <h3>${suite.name}</h3>
                <div class="suite-stats">
                    <span class="suite-status ${suite.status}">${suite.status.toUpperCase()}</span>
                    <span class="suite-duration">${Math.round(suite.duration / 1000)}s</span>
                    <span class="suite-count">${suite.tests.length} tests</span>
                </div>
            </div>
            <div class="suite-content" id="suite-${suite.name}">
                ${suite.tests.map(test => this.generateTestHtml(test)).join('')}
            </div>
        </div>`;
  }

  /**
   * Generate HTML for a test case
   */
  private generateTestHtml(test: TestResult): string {
    const statusClass = test.status === TestStatus.PASSED ? 'test-passed' : 
                       test.status === TestStatus.FAILED ? 'test-failed' : 'test-skipped';

    const screenshotHtml = test.screenshot ? 
        `<div class="test-screenshot">
            <a href="${test.screenshot}" target="_blank">
                <img src="${test.screenshot}" alt="Test Screenshot" />
            </a>
        </div>` : '';

    const errorHtml = test.error ? 
        `<div class="test-error">
            <h4>Error Details:</h4>
            <pre>${test.error}</pre>
        </div>` : '';

    return `
        <div class="test-case ${statusClass}" data-browser="${test.browser}" data-user="${test.user}" data-status="${test.status}">
            <div class="test-header">
                <h4>${test.testName}</h4>
                <div class="test-meta">
                    <span class="test-status ${test.status}">${test.status.toUpperCase()}</span>
                    <span class="test-browser">${test.browser}</span>
                    <span class="test-user">${test.user}</span>
                    <span class="test-duration">${test.duration}ms</span>
                </div>
            </div>
            ${errorHtml}
            ${screenshotHtml}
        </div>`;
  }

  /**
   * Generate JUnit XML report
   */
  private async generateJunitReport(testResults: TestResult[]): Promise<void> {
    const junitPath = path.join(this.config.outputDir, 'junit-report.xml');
    
    try {
      const xmlContent = this.generateJunitXml(testResults);
      fs.writeFileSync(junitPath, xmlContent, 'utf8');
      console.log(`📄 JUnit report generated: ${junitPath}`);
    } catch (error) {
      console.error('Error generating JUnit report:', error);
      throw error;
    }
  }

  /**
   * Generate JUnit XML content
   */
  private generateJunitXml(testResults: TestResult[]): string {
    const summary = this.calculateSummary(testResults);
    
    const testCases = testResults.map(test => {
      const className = this.extractSuiteName(test.testName);
      const testName = test.testName.replace(/[<>&"']/g, '');
      
      if (test.status === TestStatus.FAILED) {
        return `    <testcase classname="${className}" name="${testName}" time="${test.duration / 1000}">
      <failure message="Test failed">${test.error || 'Test failed without specific error message'}</failure>
    </testcase>`;
      } else if (test.status === TestStatus.SKIPPED) {
        return `    <testcase classname="${className}" name="${testName}" time="${test.duration / 1000}">
      <skipped />
    </testcase>`;
      } else {
        return `    <testcase classname="${className}" name="${testName}" time="${test.duration / 1000}" />`;
      }
    }).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="Saucedemo Automation Tests" 
           tests="${summary.total}" 
           failures="${summary.failed}" 
           skipped="${summary.skipped}" 
           time="${summary.totalDuration / 1000}">
${testCases}
</testsuite>`;
  }

  /**
   * Get Playwright version
   */
  private getPlaywrightVersion(): string {
    try {
      const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
      return packageJson.devDependencies['@playwright/test'] || 'unknown';
    } catch {
      return 'unknown';
    }
  }

  /**
   * Get default CSS styles
   */
  private getDefaultCss(): string {
    return `
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
        .header { background: white; padding: 30px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .header h1 { color: #333; margin-bottom: 10px; }
        .report-meta { color: #666; font-size: 14px; }
        .report-meta span { margin-right: 20px; }
        .summary { background: white; padding: 30px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .summary-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 20px; margin-top: 20px; }
        .card { text-align: center; padding: 20px; border-radius: 8px; }
        .card.total { background: #e3f2fd; }
        .card.passed { background: #e8f5e8; }
        .card.failed { background: #ffebee; }
        .card.skipped { background: #fff3e0; }
        .card.pass-rate { background: #f3e5f5; }
        .card.duration { background: #e0f2f1; }
        .card-value { font-size: 24px; font-weight: bold; margin-bottom: 5px; }
        .card-label { font-size: 12px; color: #666; text-transform: uppercase; }
        .filters { background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .filter-controls { display: flex; gap: 20px; margin-top: 15px; }
        .filter-group { display: flex; flex-direction: column; }
        .filter-group label { font-size: 12px; color: #666; margin-bottom: 5px; text-transform: uppercase; }
        .filter-group select { padding: 8px; border: 1px solid #ddd; border-radius: 4px; }
        .test-suites { background: white; padding: 30px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .test-suite { border: 1px solid #ddd; border-radius: 8px; margin-bottom: 15px; }
        .suite-header { padding: 15px; background: #f8f9fa; cursor: pointer; display: flex; justify-content: between; align-items: center; }
        .suite-header h3 { flex: 1; }
        .suite-stats { display: flex; gap: 15px; }
        .suite-status { padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; }
        .suite-status.passed { background: #d4edda; color: #155724; }
        .suite-status.failed { background: #f8d7da; color: #721c24; }
        .suite-status.mixed { background: #fff3cd; color: #856404; }
        .suite-content { display: none; padding: 15px; }
        .test-case { border-bottom: 1px solid #eee; padding: 15px; }
        .test-case:last-child { border-bottom: none; }
        .test-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
        .test-meta { display: flex; gap: 10px; font-size: 12px; }
        .test-status { padding: 2px 6px; border-radius: 3px; font-weight: bold; }
        .test-status.passed { background: #d4edda; color: #155724; }
        .test-status.failed { background: #f8d7da; color: #721c24; }
        .test-status.skipped { background: #fff3cd; color: #856404; }
        .test-error { background: #f8f9fa; padding: 10px; border-radius: 4px; margin-top: 10px; }
        .test-error pre { font-size: 12px; color: #721c24; white-space: pre-wrap; }
        .test-screenshot { margin-top: 10px; }
        .test-screenshot img { max-width: 200px; border: 1px solid #ddd; border-radius: 4px; }
        .artifacts { background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .artifacts-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin-top: 20px; }
        .artifact-group h3 { margin-bottom: 10px; color: #333; }
        .artifact-list { max-height: 200px; overflow-y: auto; }
        .artifact-item { padding: 5px 0; }
        .artifact-item a { color: #007bff; text-decoration: none; font-size: 14px; }
        .artifact-item a:hover { text-decoration: underline; }
    `;
  }

  /**
   * Get default JavaScript
   */
  private getDefaultJs(): string {
    return `
        function toggleSuite(suiteName) {
            const content = document.getElementById('suite-' + suiteName);
            if (content.style.display === 'none' || content.style.display === '') {
                content.style.display = 'block';
            } else {
                content.style.display = 'none';
            }
        }

        function filterTests() {
            const browserFilter = document.getElementById('browserFilter').value;
            const userFilter = document.getElementById('userFilter').value;
            const statusFilter = document.getElementById('statusFilter').value;
            
            const testCases = document.querySelectorAll('.test-case');
            
            testCases.forEach(testCase => {
                const browser = testCase.getAttribute('data-browser');
                const user = testCase.getAttribute('data-user');
                const status = testCase.getAttribute('data-status');
                
                const browserMatch = !browserFilter || browser === browserFilter;
                const userMatch = !userFilter || user === userFilter;
                const statusMatch = !statusFilter || status === statusFilter;
                
                if (browserMatch && userMatch && statusMatch) {
                    testCase.style.display = 'block';
                } else {
                    testCase.style.display = 'none';
                }
            });
        }

        // Add event listeners
        document.addEventListener('DOMContentLoaded', function() {
            document.getElementById('browserFilter').addEventListener('change', filterTests);
            document.getElementById('userFilter').addEventListener('change', filterTests);
            document.getElementById('statusFilter').addEventListener('change', filterTests);
        });
    `;
  }
}
      