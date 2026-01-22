#!/usr/bin/env node

/**
 * Script to analyze test results and determine deployment readiness
 * Used in CI/CD pipeline to implement deployment blocking on test failures
 */

import * as fs from 'fs';
import * as path from 'path';
import { DeploymentGate, TestResult } from '@utils/DeploymentGate';

interface TestResultsFile {
  suites: Array<{
    title: string;
    tests: Array<{
      title: string;
      status: string;
      duration: number;
      error?: {
        message: string;
        stack: string;
      };
    }>;
  }>;
  config: {
    projects: Array<{
      name: string;
    }>;
  };
}

async function main() {
  try {
    console.log('🔍 Analyzing test results for deployment readiness...');
    
    const environment = process.env.DEPLOYMENT_ENVIRONMENT || 'production';
    const resultsDir = process.env.TEST_RESULTS_DIR || 'reports';
    
    console.log(`Environment: ${environment}`);
    console.log(`Results directory: ${resultsDir}`);
    
    // Load test results from JSON files
    const testResults = await loadTestResults(resultsDir);
    
    if (testResults.length === 0) {
      console.error('❌ No test results found');
      process.exit(1);
    }
    
    console.log(`📊 Loaded ${testResults.length} test results`);
    
    // Analyze results and make deployment decision
    const deploymentGate = new DeploymentGate();
    const decision = await deploymentGate.analyzeTestResults(testResults, environment);
    
    // Generate and display report
    const report = deploymentGate.generateDeploymentReport(decision, testResults);
    console.log('\n' + report);
    
    // Create GitHub Actions summary if running in CI
    if (process.env.CI) {
      deploymentGate.createGitHubActionsSummary(decision);
    }
    
    // Check for emergency override
    if (!decision.allowed && deploymentGate.checkEmergencyOverride()) {
      console.log('🚨 Emergency override activated - allowing deployment despite test failures');
      process.exit(0);
    }
    
    // Exit with appropriate code
    if (decision.allowed) {
      console.log('✅ Deployment approved - all tests passed');
      process.exit(0);
    } else {
      console.log('❌ Deployment blocked - tests failed');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('💥 Error analyzing test results:', error);
    process.exit(1);
  }
}

/**
 * Load test results from JSON files in the results directory
 */
async function loadTestResults(resultsDir: string): Promise<TestResult[]> {
  const testResults: TestResult[] = [];
  
  try {
    // Look for test-results.json file
    const jsonFile = path.join(resultsDir, 'test-results.json');
    
    if (fs.existsSync(jsonFile)) {
      console.log(`📄 Loading results from ${jsonFile}`);
      const data = JSON.parse(fs.readFileSync(jsonFile, 'utf8')) as TestResultsFile;
      
      // Extract test results from Playwright JSON format
      data.suites.forEach(suite => {
        suite.tests.forEach(test => {
          // Determine browser from project name or test title
          const browser = extractBrowserName(suite.title, test.title);
          
          testResults.push({
            testName: `${suite.title} > ${test.title}`,
            status: mapTestStatus(test.status),
            browser,
            duration: test.duration || 0,
            error: test.error?.message,
            screenshot: extractScreenshotPath(test)
          });
        });
      });
    }
    
    // Also look for individual browser result files
    const browserFiles = ['chromium', 'firefox', 'webkit'].map(browser => 
      path.join(resultsDir, `${browser}-results.json`)
    );
    
    for (const browserFile of browserFiles) {
      if (fs.existsSync(browserFile)) {
        console.log(`📄 Loading results from ${browserFile}`);
        const browser = path.basename(browserFile, '-results.json');
        const data = JSON.parse(fs.readFileSync(browserFile, 'utf8'));
        
        // Process browser-specific results
        if (data.suites) {
          data.suites.forEach((suite: any) => {
            suite.tests.forEach((test: any) => {
              testResults.push({
                testName: `${suite.title} > ${test.title}`,
                status: mapTestStatus(test.status),
                browser,
                duration: test.duration || 0,
                error: test.error?.message,
                screenshot: extractScreenshotPath(test)
              });
            });
          });
        }
      }
    }
    
  } catch (error) {
    console.error('Error loading test results:', error);
  }
  
  return testResults;
}

/**
 * Extract browser name from test suite or title
 */
function extractBrowserName(suiteTitle: string, testTitle: string): string {
  const text = `${suiteTitle} ${testTitle}`.toLowerCase();
  
  if (text.includes('chromium') || text.includes('chrome')) return 'chromium';
  if (text.includes('firefox')) return 'firefox';
  if (text.includes('webkit') || text.includes('safari')) return 'webkit';
  
  // Default to chromium if browser can't be determined
  return 'chromium';
}

/**
 * Map Playwright test status to our standard format
 */
function mapTestStatus(status: string): 'passed' | 'failed' | 'skipped' {
  switch (status.toLowerCase()) {
    case 'passed':
      return 'passed';
    case 'failed':
      return 'failed';
    case 'skipped':
    case 'pending':
      return 'skipped';
    default:
      return 'failed';
  }
}

/**
 * Extract screenshot path from test result
 */
function extractScreenshotPath(test: any): string | undefined {
  // Look for screenshot in test attachments or error details
  if (test.attachments) {
    const screenshot = test.attachments.find((att: any) => 
      att.name === 'screenshot' || att.contentType?.includes('image')
    );
    return screenshot?.path;
  }
  
  return undefined;
}

/**
 * Display usage information
 */
function displayUsage() {
  console.log(`
Usage: node analyze-test-results.js [options]

Environment Variables:
  DEPLOYMENT_ENVIRONMENT    Target environment (default: production)
  TEST_RESULTS_DIR         Directory containing test results (default: reports)
  EMERGENCY_DEPLOYMENT_OVERRIDE  Set to 'true' to override deployment blocking
  EMERGENCY_APPROVER       Name of person approving emergency override

Examples:
  # Analyze results for production deployment
  DEPLOYMENT_ENVIRONMENT=production node analyze-test-results.js
  
  # Analyze results for staging deployment
  DEPLOYMENT_ENVIRONMENT=staging node analyze-test-results.js
  
  # Emergency override (requires approval)
  EMERGENCY_DEPLOYMENT_OVERRIDE=true EMERGENCY_APPROVER=john.doe node analyze-test-results.js
`);
}

// Handle command line arguments
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  displayUsage();
  process.exit(0);
}

// Run the main function
main().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});