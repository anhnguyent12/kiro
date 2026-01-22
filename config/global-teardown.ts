import { FullConfig } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { generateFinalReport, cleanupTestArtifacts } from '@utils/ReportingFixtures';
import { ParallelExecutionUtils } from '@utils/ParallelExecutionUtils';
import { BrowserManager } from '@utils/BrowserManager';

/**
 * Global teardown for Playwright tests with parallel execution optimization
 * Runs once after all tests to clean up the environment and generate final reports
 */
async function globalTeardown(config: FullConfig) {
  console.log('🧹 Starting global teardown for Saucedemo automation tests...');
  
  try {
    // Generate parallel execution report
    console.log('📊 Generating parallel execution report...');
    ParallelExecutionUtils.logExecutionSummary();
    
    const executionReport = ParallelExecutionUtils.generateExecutionReport();
    const reportsDir = path.join(process.cwd(), 'reports');
    const parallelReportPath = path.join(reportsDir, 'parallel-execution', 'execution-report.json');
    
    // Ensure directory exists
    const parallelReportsDir = path.dirname(parallelReportPath);
    if (!fs.existsSync(parallelReportsDir)) {
      fs.mkdirSync(parallelReportsDir, { recursive: true });
    }
    
    fs.writeFileSync(parallelReportPath, JSON.stringify(executionReport, null, 2));
    console.log('📄 Parallel execution report saved to reports/parallel-execution/execution-report.json');
    
  } catch (error) {
    console.error('❌ Error generating parallel execution report:', error);
  }
  
  try {
    // Generate final advanced report
    await generateFinalReport();
  } catch (error) {
    console.error('❌ Error generating final report:', error);
  }
  
  try {
    // Clean up browser resources
    console.log('🧹 Cleaning up browser resources...');
    await BrowserManager.cleanupAll();
  } catch (error) {
    console.error('❌ Error cleaning up browser resources:', error);
  }
  
  try {
    // Clean up old test artifacts (older than 24 hours)
    await cleanupTestArtifacts(24);
  } catch (error) {
    console.error('❌ Error cleaning up test artifacts:', error);
  }
  
  // Clean up temporary files if needed
  const tempDir = path.join(process.cwd(), 'temp');
  if (fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
    console.log('🗑️ Cleaned up temporary files');
  }
  
  // Generate summary report (legacy support)
  const jsonReportPath = path.join(process.cwd(), 'reports', 'test-results.json');
  
  if (fs.existsSync(jsonReportPath)) {
    try {
      const reportData = JSON.parse(fs.readFileSync(jsonReportPath, 'utf8'));
      
      // Calculate summary from Playwright's report format
      let totalTests = 0;
      let passed = 0;
      let failed = 0;
      let skipped = 0;
      
      if (reportData.suites) {
        reportData.suites.forEach((suite: any) => {
          if (suite.specs) {
            suite.specs.forEach((spec: any) => {
              if (spec.tests) {
                spec.tests.forEach((test: any) => {
                  totalTests++;
                  if (test.results && test.results.length > 0) {
                    const result = test.results[0];
                    if (result.status === 'passed') {
                      passed++;
                    } else if (result.status === 'failed') {
                      failed++;
                    } else {
                      skipped++;
                    }
                  }
                });
              }
            });
          }
        });
      }
      
      const summary = {
        totalTests,
        passed,
        failed,
        skipped,
        duration: reportData.stats?.duration || 0,
        parallelExecution: {
          workersUsed: config.workers || 1,
          fullyParallel: config.fullyParallel || false
        }
      };
      
      console.log('📊 Test Execution Summary:');
      console.log(`   Total Tests: ${summary.totalTests}`);
      console.log(`   Passed: ${summary.passed}`);
      console.log(`   Failed: ${summary.failed}`);
      console.log(`   Skipped: ${summary.skipped}`);
      console.log(`   Duration: ${Math.round(summary.duration / 1000)}s`);
      console.log(`   Workers Used: ${summary.parallelExecution.workersUsed}`);
      console.log(`   Fully Parallel: ${summary.parallelExecution.fullyParallel}`);
      
      // Write summary to file
      const summaryPath = path.join(process.cwd(), 'reports', 'test-summary.json');
      fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
      console.log('📄 Test summary saved to reports/test-summary.json');
      
    } catch (error) {
      console.warn('⚠️ Could not generate test summary:', error);
    }
  }
  
  // Log final resource usage
  BrowserManager.logResourceUsage('Global teardown completed');
  
  console.log('✅ Global teardown completed successfully with parallel execution cleanup');
}

export default globalTeardown;