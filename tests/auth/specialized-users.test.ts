import { test, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { InventoryPage } from '@pages/InventoryPage';
import { TestDataManager } from '@data/TestDataManager';
import { UserType } from '@data/types';
import { PerformanceUtils } from '@utils/PerformanceUtils';

test.describe('Specialized Users Comprehensive Tests', () => {
  let loginPage: LoginPage;
  let inventoryPage: InventoryPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    inventoryPage = new InventoryPage(page);
    await loginPage.navigate();
  });

  test('should test all specialized user types and document their behaviors', async ({ page }) => {
    const specializedUsers = TestDataManager.getDetailedUsers().filter(user => 
      user.userType === UserType.PROBLEM || user.userType === UserType.PERFORMANCE_GLITCH
    );
    
    const userTestResults: any[] = [];
    
    for (const user of specializedUsers) {
      console.log(`\n=== Testing ${user.userType} ===`);
      
      // Navigate to login page for each user
      await loginPage.navigate();
      
      // Measure login performance
      const loginMetrics = await PerformanceUtils.measureLoginPerformance(
        page,
        user.username,
        user.password
      );
      
      // Verify login success
      expect(loginMetrics.isSuccess).toBe(true);
      expect(await inventoryPage.isLoaded()).toBe(true);
      
      // Test specific behaviors based on user type
      const userResult: any = {
        userType: user.userType,
        username: user.username,
        loginMetrics,
        behaviors: {},
        issues: []
      };
      
      if (user.userType === UserType.PROBLEM) {
        // Test problem user specific behaviors
        const brokenImages = await inventoryPage.getBrokenImages();
        const imagesLoadCorrectly = await inventoryPage.areImagesLoadedCorrectly();
        
        userResult.behaviors.brokenImages = brokenImages;
        userResult.behaviors.imagesLoadCorrectly = imagesLoadCorrectly;
        
        if (brokenImages.length > 0) {
          userResult.issues.push(`Found ${brokenImages.length} broken images`);
        }
        
        if (!imagesLoadCorrectly) {
          userResult.issues.push('Some images are not loading correctly');
        }
      }
      
      if (user.userType === UserType.PERFORMANCE_GLITCH) {
        // Test performance glitch user specific behaviors
        const thresholds = PerformanceUtils.getDefaultThresholds('performance_glitch');
        const assessment = PerformanceUtils.assessPerformance(loginMetrics, thresholds);
        
        userResult.behaviors.performanceAssessment = assessment;
        
        if (!assessment.isAcceptable) {
          userResult.issues.push('Performance below acceptable thresholds');
        }
        
        if (assessment.hasWarnings) {
          userResult.issues.push('Performance has warnings');
        }
      }
      
      // Test common functionality for all users
      const productCount = await inventoryPage.getProductCount();
      const productNames = await inventoryPage.getProductNames();
      
      userResult.behaviors.productCount = productCount;
      userResult.behaviors.canViewProducts = productNames.length > 0;
      
      // Test add to cart functionality
      if (productNames.length > 0) {
        const initialCartCount = await inventoryPage.getCartItemCount();
        await inventoryPage.addProductToCart(productNames[0]);
        const newCartCount = await inventoryPage.getCartItemCount();
        
        userResult.behaviors.canAddToCart = newCartCount > initialCartCount;
        userResult.behaviors.cartFunctionality = {
          initialCount: initialCartCount,
          newCount: newCartCount,
          addedSuccessfully: newCartCount > initialCartCount
        };
      }
      
      // Test logout functionality
      await inventoryPage.logout();
      const loggedOut = await loginPage.isLoaded();
      userResult.behaviors.canLogout = loggedOut;
      
      userTestResults.push(userResult);
      
      // Log results for this user
      console.log(`${user.userType} Results:`);
      console.log(`- Login Time: ${loginMetrics.totalTime}ms`);
      console.log(`- Issues Found: ${userResult.issues.length}`);
      userResult.issues.forEach((issue: string) => console.log(`  - ${issue}`));
      console.log(`- Can View Products: ${userResult.behaviors.canViewProducts}`);
      console.log(`- Can Add to Cart: ${userResult.behaviors.canAddToCart}`);
      console.log(`- Can Logout: ${userResult.behaviors.canLogout}`);
    }
    
    // Generate comprehensive report
    console.log('\n=== Specialized Users Summary Report ===');
    console.log(JSON.stringify(userTestResults, null, 2));
    
    // Verify all users were tested
    expect(userTestResults.length).toBe(specializedUsers.length);
    
    // Verify all users can perform basic functions despite their issues
    userTestResults.forEach(result => {
      expect(result.loginMetrics.isSuccess).toBe(true);
      expect(result.behaviors.canViewProducts).toBe(true);
      expect(result.behaviors.canLogout).toBe(true);
    });
  });

  test('should compare performance between problem_user and performance_glitch_user', async ({ page }) => {
    const problemUser = TestDataManager.getUserByType(UserType.PROBLEM);
    const performanceGlitchUser = TestDataManager.getUserByType(UserType.PERFORMANCE_GLITCH);
    
    if (!problemUser || !performanceGlitchUser) {
      throw new Error('Required specialized users not found in test data');
    }
    
    // Test problem_user
    await loginPage.navigate();
    const problemUserMetrics = await PerformanceUtils.measureLoginPerformance(
      page,
      problemUser.username,
      problemUser.password
    );
    
    await inventoryPage.logout();
    
    // Test performance_glitch_user
    await loginPage.navigate();
    const performanceGlitchMetrics = await PerformanceUtils.measureLoginPerformance(
      page,
      performanceGlitchUser.username,
      performanceGlitchUser.password
    );
    
    // Compare results
    const comparison = {
      problemUser: {
        username: problemUser.username,
        loginTime: problemUserMetrics.totalTime,
        success: problemUserMetrics.isSuccess
      },
      performanceGlitchUser: {
        username: performanceGlitchUser.username,
        loginTime: performanceGlitchMetrics.totalTime,
        success: performanceGlitchMetrics.isSuccess
      },
      performanceDifference: performanceGlitchMetrics.totalTime - problemUserMetrics.totalTime,
      performanceRatio: performanceGlitchMetrics.totalTime / problemUserMetrics.totalTime
    };
    
    console.log('Performance Comparison:');
    console.log(JSON.stringify(comparison, null, 2));
    
    // Both users should be able to login successfully
    expect(problemUserMetrics.isSuccess).toBe(true);
    expect(performanceGlitchMetrics.isSuccess).toBe(true);
    
    // Performance glitch user is typically slower
    expect(performanceGlitchMetrics.totalTime).toBeGreaterThan(0);
    expect(problemUserMetrics.totalTime).toBeGreaterThan(0);
    
    // Document the performance characteristics
    console.log(`Problem user login time: ${problemUserMetrics.totalTime}ms`);
    console.log(`Performance glitch user login time: ${performanceGlitchMetrics.totalTime}ms`);
    console.log(`Performance difference: ${comparison.performanceDifference}ms`);
  });

  test('should validate specialized user behaviors match expected patterns', async ({ page }) => {
    const detailedUsers = TestDataManager.getDetailedUsers();
    
    for (const user of detailedUsers) {
      if (user.userType === UserType.PROBLEM || user.userType === UserType.PERFORMANCE_GLITCH) {
        console.log(`\n=== Validating ${user.userType} behavior patterns ===`);
        
        // Login
        await loginPage.navigate();
        await loginPage.login(user.username, user.password);
        const loginSuccess = await loginPage.waitForLoginResult();
        
        // Validate expected behaviors
        expect(loginSuccess).toBe(user.expectedBehavior.canLogin);
        
        if (user.expectedBehavior.canLogin) {
          expect(await inventoryPage.isLoaded()).toBe(true);
          
          // Test UI problems for problem user
          if (user.expectedBehavior.hasUIProblems) {
            const brokenImages = await inventoryPage.getBrokenImages();
            console.log(`UI Problems detected: ${brokenImages.length} broken images`);
            
            // Document UI issues (don't fail test, just document)
            if (brokenImages.length > 0) {
              console.log('Broken image sources:', brokenImages);
            }
          }
          
          // Test performance issues for performance glitch user
          if (user.expectedBehavior.hasPerformanceIssues) {
            const pageMetrics = await PerformanceUtils.measurePageLoadTime(page);
            console.log(`Performance metrics: ${pageMetrics.totalLoadTime}ms total load time`);
            
            // Performance glitch user should have measurable performance impact
            expect(pageMetrics.totalLoadTime).toBeGreaterThan(0);
          }
          
          // Test basic functionality still works
          const productCount = await inventoryPage.getProductCount();
          expect(productCount).toBeGreaterThan(0);
          
          // Logout
          await inventoryPage.logout();
          expect(await loginPage.isLoaded()).toBe(true);
        }
        
        console.log(`${user.userType} behavior validation completed`);
      }
    }
  });

  test('should create performance baseline for specialized users', async ({ page }) => {
    const standardUser = TestDataManager.getUserByType(UserType.STANDARD);
    const problemUser = TestDataManager.getUserByType(UserType.PROBLEM);
    const performanceGlitchUser = TestDataManager.getUserByType(UserType.PERFORMANCE_GLITCH);
    
    if (!standardUser || !problemUser || !performanceGlitchUser) {
      throw new Error('Required users not found in test data');
    }
    
    const baseline: any = {
      timestamp: new Date().toISOString(),
      measurements: {}
    };
    
    // Measure each user type
    const users = [
      { user: standardUser, type: 'standard' },
      { user: problemUser, type: 'problem' },
      { user: performanceGlitchUser, type: 'performance_glitch' }
    ];
    
    for (const { user, type } of users) {
      await loginPage.navigate();
      
      const metrics = await PerformanceUtils.measureLoginPerformance(
        page,
        user.username,
        user.password
      );
      
      baseline.measurements[type] = {
        username: user.username,
        loginTime: metrics.totalTime,
        pageLoadTime: metrics.pageLoadMetrics.totalLoadTime,
        formFillTime: metrics.formFillTime,
        loginSubmissionTime: metrics.loginSubmissionTime,
        success: metrics.isSuccess
      };
      
      // Logout for next test
      if (metrics.isSuccess) {
        await inventoryPage.logout();
      }
    }
    
    // Calculate relative performance
    const standardTime = baseline.measurements.standard.loginTime;
    baseline.relativePerformance = {
      problemUserRatio: baseline.measurements.problem.loginTime / standardTime,
      performanceGlitchUserRatio: baseline.measurements.performance_glitch.loginTime / standardTime
    };
    
    console.log('Performance Baseline Report:');
    console.log(JSON.stringify(baseline, null, 2));
    
    // Verify all measurements were successful
    expect(baseline.measurements.standard.success).toBe(true);
    expect(baseline.measurements.problem.success).toBe(true);
    expect(baseline.measurements.performance_glitch.success).toBe(true);
    
    // Verify we have meaningful performance data
    expect(baseline.measurements.standard.loginTime).toBeGreaterThan(0);
    expect(baseline.measurements.problem.loginTime).toBeGreaterThan(0);
    expect(baseline.measurements.performance_glitch.loginTime).toBeGreaterThan(0);
  });
});