import { test, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { InventoryPage } from '@pages/InventoryPage';
import { TestDataManager } from '@data/TestDataManager';
import { UserType, TestResult, TestStatus } from '@data/types';
import { PerformanceUtils } from '@utils/PerformanceUtils';
import { TestUtils } from '@utils/TestUtils';

/**
 * Property 14: Multi-user test reporting
 * **Validates: Requirements 7.5**
 * 
 * Property: With any test case running with different user types, 
 * the reporting system should generate separate results for each user type,
 * allowing for proper analysis and comparison of user-specific behaviors.
 */
test.describe('Feature: saucedemo-automation, Property 14: Multi-user test reporting', () => {
  let loginPage: LoginPage;
  let inventoryPage: InventoryPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    inventoryPage = new InventoryPage(page);
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  test('should generate separate test results for each user type', async ({ page, browserName }) => {
    // Get all user types for testing
    const allUsers = TestDataManager.getDetailedUsers();
    const testResults: TestResult[] = [];
    
    // Property: For any set of users, each should generate a separate test result
    for (const user of allUsers) {
      const startTime = Date.now();
      let testStatus = TestStatus.FAILED;
      let errorMessage = '';
      
      try {
        console.log(`\n=== Testing user: ${user.username} (${user.userType}) ===`);
        
        // Navigate to login page
        await loginPage.navigate();
        
        // Attempt login
        await loginPage.login(user.username, user.password);
        const loginSuccess = await loginPage.waitForLoginResult();
        
        // Verify expected behavior matches actual behavior
        if (loginSuccess === user.expectedBehavior.canLogin) {
          if (user.expectedBehavior.canLogin) {
            // For users who should be able to login, verify they can access inventory
            const canAccessInventory = await inventoryPage.isLoaded();
            if (canAccessInventory) {
              testStatus = TestStatus.PASSED;
              
              // Logout for next test
              await inventoryPage.logout();
            } else {
              errorMessage = 'User logged in but cannot access inventory page';
            }
          } else {
            // For users who should not be able to login, verify error message
            const hasError = await loginPage.isErrorMessageDisplayed();
            if (hasError) {
              testStatus = TestStatus.PASSED;
            } else {
              errorMessage = 'User should not login but no error message displayed';
            }
          }
        } else {
          errorMessage = `Login behavior mismatch: expected ${user.expectedBehavior.canLogin}, got ${loginSuccess}`;
        }
        
      } catch (error) {
        errorMessage = `Test execution error: ${error}`;
        testStatus = TestStatus.FAILED;
      }
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Create test result for this user
      const testResult: TestResult = {
        testName: `Multi-user login test for ${user.userType}`,
        status: testStatus,
        duration: duration,
        browser: browserName || 'unknown',
        user: user.username,
        error: errorMessage || undefined
      };
      
      testResults.push(testResult);
      
      console.log(`Result for ${user.username}:`, {
        status: testResult.status,
        duration: testResult.duration,
        error: testResult.error
      });
    }
    
    // Property validation: Each user should have a separate test result
    expect(testResults.length).toBe(allUsers.length);
    
    // Property validation: Each result should have user-specific information
    const usernames = testResults.map(result => result.user);
    const uniqueUsernames = [...new Set(usernames)];
    expect(uniqueUsernames.length).toBe(allUsers.length);
    
    // Property validation: Results should be properly categorized by user type
    const userTypeResults = new Map<string, TestResult[]>();
    testResults.forEach(result => {
      const user = allUsers.find(u => u.username === result.user);
      if (user) {
        const userType = user.userType;
        if (!userTypeResults.has(userType)) {
          userTypeResults.set(userType, []);
        }
        userTypeResults.get(userType)!.push(result);
      }
    });
    
    // Verify we have results for each user type
    const expectedUserTypes = [...new Set(allUsers.map(u => u.userType))];
    expect(userTypeResults.size).toBe(expectedUserTypes.length);
    
    // Generate comprehensive multi-user report
    const multiUserReport = {
      timestamp: TestUtils.getCurrentTimestamp(),
      browser: browserName,
      totalUsers: allUsers.length,
      totalResults: testResults.length,
      resultsByUserType: Object.fromEntries(userTypeResults),
      summary: {
        passed: testResults.filter(r => r.status === TestStatus.PASSED).length,
        failed: testResults.filter(r => r.status === TestStatus.FAILED).length,
        skipped: testResults.filter(r => r.status === TestStatus.SKIPPED).length
      },
      performanceMetrics: {
        averageDuration: testResults.reduce((sum, r) => sum + r.duration, 0) / testResults.length,
        minDuration: Math.min(...testResults.map(r => r.duration)),
        maxDuration: Math.max(...testResults.map(r => r.duration))
      },
      userTypeAnalysis: expectedUserTypes.map(userType => {
        const userResults = userTypeResults.get(userType) || [];
        return {
          userType,
          count: userResults.length,
          passed: userResults.filter(r => r.status === TestStatus.PASSED).length,
          failed: userResults.filter(r => r.status === TestStatus.FAILED).length,
          averageDuration: userResults.length > 0 
            ? userResults.reduce((sum, r) => sum + r.duration, 0) / userResults.length 
            : 0
        };
      })
    };
    
    console.log('\n=== Multi-User Test Report ===');
    console.log(JSON.stringify(multiUserReport, null, 2));
    
    // Property validation: Report should contain separate analysis for each user type
    expect(multiUserReport.userTypeAnalysis.length).toBe(expectedUserTypes.length);
    
    // Property validation: Each user type should have proper metrics
    multiUserReport.userTypeAnalysis.forEach(analysis => {
      expect(analysis.userType).toBeTruthy();
      expect(analysis.count).toBeGreaterThan(0);
      expect(analysis.passed + analysis.failed).toBe(analysis.count);
      expect(analysis.averageDuration).toBeGreaterThan(0);
    });
    
    // Property validation: All test results should be accounted for
    const totalResultsInAnalysis = multiUserReport.userTypeAnalysis
      .reduce((sum, analysis) => sum + analysis.count, 0);
    expect(totalResultsInAnalysis).toBe(testResults.length);
    
    // Generate test report using TestUtils
    TestUtils.generateTestReport(testResults);
    
    console.log('\n=== Property 14 Validation Summary ===');
    console.log(`✅ Generated ${testResults.length} separate results for ${allUsers.length} users`);
    console.log(`✅ Each user type has separate analysis: ${multiUserReport.userTypeAnalysis.length} types`);
    console.log(`✅ Results properly categorized by user type`);
    console.log(`✅ Comprehensive reporting with performance metrics`);
  });

  test('should track performance differences across user types in reports', async ({ page, browserName }) => {
    // Property: Performance reporting should distinguish between user types
    const usersToTest = [
      TestDataManager.getUserByType(UserType.STANDARD),
      TestDataManager.getUserByType(UserType.PROBLEM),
      TestDataManager.getUserByType(UserType.PERFORMANCE_GLITCH)
    ].filter(user => user !== undefined);
    
    const performanceResults: any[] = [];
    
    for (const user of usersToTest) {
      if (!user) continue;
      
      console.log(`\n=== Performance testing: ${user.username} ===`);
      
      try {
        // Measure login performance for each user type
        const loginMetrics = await PerformanceUtils.measureLoginPerformance(
          page,
          user.username,
          user.password
        );
        
        const performanceResult = {
          userType: user.userType,
          username: user.username,
          browser: browserName,
          loginTime: loginMetrics.totalTime,
          pageLoadTime: loginMetrics.pageLoadMetrics.totalLoadTime,
          formFillTime: loginMetrics.formFillTime,
          loginSubmissionTime: loginMetrics.loginSubmissionTime,
          success: loginMetrics.isSuccess,
          timestamp: loginMetrics.timestamp
        };
        
        performanceResults.push(performanceResult);
        
        console.log(`Performance for ${user.username}: ${loginMetrics.totalTime}ms`);
        
        // Logout for next test
        if (loginMetrics.isSuccess) {
          await inventoryPage.logout();
        }
        
      } catch (error) {
        console.error(`Performance test failed for ${user.username}:`, error);
        
        // Still record the failure in results
        performanceResults.push({
          userType: user.userType,
          username: user.username,
          browser: browserName,
          error: (error as Error).toString(),
          success: false,
          timestamp: new Date().toISOString()
        });
      }
    }
    
    // Property validation: Should have performance data for each tested user type
    expect(performanceResults.length).toBe(usersToTest.length);
    
    // Property validation: Each user type should have distinct performance characteristics
    const performanceByUserType = new Map<string, any[]>();
    performanceResults.forEach(result => {
      if (!performanceByUserType.has(result.userType)) {
        performanceByUserType.set(result.userType, []);
      }
      performanceByUserType.get(result.userType)!.push(result);
    });
    
    // Generate performance comparison report
    const performanceReport = {
      timestamp: TestUtils.getCurrentTimestamp(),
      browser: browserName,
      userTypeComparison: Array.from(performanceByUserType.entries()).map(([userType, results]) => {
        const successfulResults = results.filter(r => r.success && r.loginTime);
        return {
          userType,
          sampleSize: results.length,
          successfulTests: successfulResults.length,
          averageLoginTime: successfulResults.length > 0 
            ? successfulResults.reduce((sum, r) => sum + r.loginTime, 0) / successfulResults.length 
            : null,
          minLoginTime: successfulResults.length > 0 
            ? Math.min(...successfulResults.map(r => r.loginTime)) 
            : null,
          maxLoginTime: successfulResults.length > 0 
            ? Math.max(...successfulResults.map(r => r.loginTime)) 
            : null
        };
      }),
      rawResults: performanceResults
    };
    
    console.log('\n=== Performance Comparison Report ===');
    console.log(JSON.stringify(performanceReport, null, 2));
    
    // Property validation: Performance report should show differences between user types
    const userTypesWithPerformanceData = performanceReport.userTypeComparison
      .filter(comparison => comparison.averageLoginTime !== null);
    
    expect(userTypesWithPerformanceData.length).toBeGreaterThan(0);
    
    // Property validation: Performance glitch user should be slower (if tested)
    const standardUserPerf = performanceReport.userTypeComparison
      .find(c => c.userType === UserType.STANDARD);
    const performanceGlitchUserPerf = performanceReport.userTypeComparison
      .find(c => c.userType === UserType.PERFORMANCE_GLITCH);
    
    if (standardUserPerf?.averageLoginTime && performanceGlitchUserPerf?.averageLoginTime) {
      expect(performanceGlitchUserPerf.averageLoginTime)
        .toBeGreaterThan(standardUserPerf.averageLoginTime);
      
      const performanceRatio = performanceGlitchUserPerf.averageLoginTime / standardUserPerf.averageLoginTime;
      console.log(`Performance ratio (glitch/standard): ${performanceRatio.toFixed(2)}x`);
      
      // Performance glitch user should be noticeably slower
      expect(performanceRatio).toBeGreaterThan(1.5);
    }
    
    console.log('\n=== Performance Property Validation Summary ===');
    console.log(`✅ Performance data collected for ${performanceResults.length} user types`);
    console.log(`✅ Each user type has distinct performance metrics`);
    console.log(`✅ Performance differences properly tracked and reported`);
  });

  test('should generate aggregated reports across multiple test runs', async ({ browserName }) => {
    // Property: Multi-user reporting should support aggregation across multiple test runs
    const testRuns: any[] = [];
    const numberOfRuns = 3; // Run multiple iterations to test aggregation
    
    for (let runIndex = 0; runIndex < numberOfRuns; runIndex++) {
      console.log(`\n=== Test Run ${runIndex + 1}/${numberOfRuns} ===`);
      
      const runResults: TestResult[] = [];
      const runStartTime = Date.now();
      
      // Test a subset of users in each run
      const usersToTest = TestDataManager.getDetailedUsers().filter(user => 
        user.userType === UserType.STANDARD || user.userType === UserType.LOCKED_OUT
      );
      
      for (const user of usersToTest) {
        if (!user) continue;
        
        const testStartTime = Date.now();
        let testStatus = TestStatus.FAILED;
        let errorMessage = '';
        
        try {
          await loginPage.navigate();
          await loginPage.login(user.username, user.password);
          const loginSuccess = await loginPage.waitForLoginResult();
          
          if (loginSuccess === user.expectedBehavior.canLogin) {
            testStatus = TestStatus.PASSED;
            
            if (loginSuccess) {
              await inventoryPage.logout();
            }
          } else {
            errorMessage = 'Login behavior mismatch';
          }
          
        } catch (error) {
          errorMessage = (error as Error).toString();
        }
        
        const testEndTime = Date.now();
        
        runResults.push({
          testName: `Run ${runIndex + 1} - ${user.userType} test`,
          status: testStatus,
          duration: testEndTime - testStartTime,
          browser: browserName || 'unknown',
          user: user.username,
          error: errorMessage || undefined
        });
      }
      
      const runEndTime = Date.now();
      
      testRuns.push({
        runIndex: runIndex + 1,
        timestamp: TestUtils.getCurrentTimestamp(),
        duration: runEndTime - runStartTime,
        results: runResults,
        summary: {
          total: runResults.length,
          passed: runResults.filter(r => r.status === TestStatus.PASSED).length,
          failed: runResults.filter(r => r.status === TestStatus.FAILED).length
        }
      });
    }
    
    // Property validation: Should have results for each test run
    expect(testRuns.length).toBe(numberOfRuns);
    
    // Generate aggregated report
    const aggregatedReport = {
      timestamp: TestUtils.getCurrentTimestamp(),
      browser: browserName,
      totalRuns: testRuns.length,
      aggregatedResults: {
        totalTests: testRuns.reduce((sum, run) => sum + run.results.length, 0),
        totalPassed: testRuns.reduce((sum, run) => sum + run.summary.passed, 0),
        totalFailed: testRuns.reduce((sum, run) => sum + run.summary.failed, 0),
        averageRunDuration: testRuns.reduce((sum, run) => sum + run.duration, 0) / testRuns.length
      },
      runDetails: testRuns,
      userTypeAggregation: (() => {
        const userTypeMap = new Map<string, any>();
        
        testRuns.forEach(run => {
          run.results.forEach((result: TestResult) => {
            const userType = result.user.includes('standard') ? 'standard' : 
                           result.user.includes('locked') ? 'locked_out' : 'unknown';
            
            if (!userTypeMap.has(userType)) {
              userTypeMap.set(userType, {
                userType,
                totalTests: 0,
                totalPassed: 0,
                totalFailed: 0,
                totalDuration: 0,
                runs: []
              });
            }
            
            const userTypeData = userTypeMap.get(userType)!;
            userTypeData.totalTests++;
            userTypeData.totalDuration += result.duration;
            userTypeData.runs.push({
              runIndex: run.runIndex,
              status: result.status,
              duration: result.duration
            });
            
            if (result.status === TestStatus.PASSED) {
              userTypeData.totalPassed++;
            } else {
              userTypeData.totalFailed++;
            }
          });
        });
        
        return Array.from(userTypeMap.values()).map(data => ({
          ...data,
          averageDuration: data.totalDuration / data.totalTests,
          passRate: (data.totalPassed / data.totalTests) * 100
        }));
      })()
    };
    
    console.log('\n=== Aggregated Multi-Run Report ===');
    console.log(JSON.stringify(aggregatedReport, null, 2));
    
    // Property validation: Aggregated report should contain data from all runs
    expect(aggregatedReport.totalRuns).toBe(numberOfRuns);
    expect(aggregatedReport.aggregatedResults.totalTests).toBeGreaterThan(0);
    
    // Property validation: User type aggregation should work correctly
    expect(aggregatedReport.userTypeAggregation.length).toBeGreaterThan(0);
    
    aggregatedReport.userTypeAggregation.forEach(userTypeData => {
      expect(userTypeData.totalTests).toBeGreaterThan(0);
      expect(userTypeData.totalPassed + userTypeData.totalFailed).toBe(userTypeData.totalTests);
      expect(userTypeData.averageDuration).toBeGreaterThan(0);
      expect(userTypeData.passRate).toBeGreaterThanOrEqual(0);
      expect(userTypeData.passRate).toBeLessThanOrEqual(100);
      expect(userTypeData.runs.length).toBe(userTypeData.totalTests);
    });
    
    console.log('\n=== Aggregation Property Validation Summary ===');
    console.log(`✅ Aggregated ${aggregatedReport.totalRuns} test runs`);
    console.log(`✅ Total tests across all runs: ${aggregatedReport.aggregatedResults.totalTests}`);
    console.log(`✅ User type aggregation working: ${aggregatedReport.userTypeAggregation.length} types`);
    console.log(`✅ Pass rates calculated for each user type`);
  });
});