import { test, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { InventoryPage } from '@pages/InventoryPage';
import { TestDataManager } from '@data/TestDataManager';
import { UserType } from '@data/types';
import { PerformanceUtils, PerformanceThresholds } from '@utils/PerformanceUtils';

test.describe('Performance Glitch User Specialized Tests', () => {
  let loginPage: LoginPage;
  let inventoryPage: InventoryPage;
  let performanceGlitchUser: any;
  let performanceThresholds: PerformanceThresholds;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    inventoryPage = new InventoryPage(page);
    
    // Get performance glitch user credentials
    performanceGlitchUser = TestDataManager.getUserByType(UserType.PERFORMANCE_GLITCH);
    if (!performanceGlitchUser) {
      throw new Error('Performance glitch user not found in test data');
    }
    
    // Set performance thresholds for performance glitch user
    performanceThresholds = PerformanceUtils.getDefaultThresholds('performance_glitch');
    
    // Navigate to login page
    await loginPage.navigate();
  });

  test('should measure login performance for performance_glitch_user', async ({ page }) => {
    // Measure login performance
    const loginMetrics = await PerformanceUtils.measureLoginPerformance(
      page,
      performanceGlitchUser.username,
      performanceGlitchUser.password
    );
    
    // Verify login was successful
    expect(loginMetrics.isSuccess).toBe(true);
    expect(loginMetrics.hasError).toBe(false);
    
    // Log performance metrics
    console.log(PerformanceUtils.formatMetricsReport(loginMetrics));
    
    // Assess performance against thresholds
    const assessment = PerformanceUtils.assessPerformance(loginMetrics, performanceThresholds);
    
    console.log('Performance Assessment:');
    console.log(`- Overall Rating: ${assessment.overallRating}`);
    console.log(`- Is Acceptable: ${assessment.isAcceptable}`);
    console.log(`- Has Warnings: ${assessment.hasWarnings}`);
    
    if (assessment.issues.length > 0) {
      console.log('Issues:');
      assessment.issues.forEach(issue => console.log(`  - ${issue}`));
    }
    
    if (assessment.warnings.length > 0) {
      console.log('Warnings:');
      assessment.warnings.forEach(warning => console.log(`  - ${warning}`));
    }
    
    // For performance_glitch_user, we expect slower performance
    // The test documents the performance characteristics
    expect(loginMetrics.totalTime).toBeGreaterThan(0);
    expect(loginMetrics.username).toBe(performanceGlitchUser.username);
  });

  test('should measure page load performance on inventory page', async ({ page }) => {
    // Login first
    await loginPage.login(performanceGlitchUser.username, performanceGlitchUser.password);
    await loginPage.waitForLoginResult();
    
    // Measure inventory page load performance
    const pageMetrics = await PerformanceUtils.measurePageLoadTime(page);
    
    // Log performance metrics
    console.log(PerformanceUtils.formatMetricsReport(pageMetrics));
    
    // Assess performance
    const assessment = PerformanceUtils.assessPerformance(pageMetrics, performanceThresholds);
    
    console.log('Inventory Page Performance Assessment:');
    console.log(`- Overall Rating: ${assessment.overallRating}`);
    console.log(`- Total Load Time: ${pageMetrics.totalLoadTime}ms`);
    console.log(`- DOM Content Loaded: ${pageMetrics.domContentLoaded}ms`);
    console.log(`- First Contentful Paint: ${pageMetrics.firstContentfulPaint}ms`);
    
    // Verify page loaded successfully despite performance issues
    expect(await inventoryPage.isLoaded()).toBe(true);
    expect(pageMetrics.totalLoadTime).toBeGreaterThan(0);
  });

  test('should measure interaction performance for cart operations', async ({ page }) => {
    // Login first
    await loginPage.login(performanceGlitchUser.username, performanceGlitchUser.password);
    await loginPage.waitForLoginResult();
    
    expect(await inventoryPage.isLoaded()).toBe(true);
    
    // Get a product to add to cart
    const productNames = await inventoryPage.getProductNames();
    expect(productNames.length).toBeGreaterThan(0);
    
    const firstProduct = productNames[0];
    
    // Measure add to cart interaction time
    const addToCartTime = await PerformanceUtils.measureInteractionTime(
      page,
      async () => {
        await inventoryPage.addProductToCart(firstProduct);
      }
    );
    
    console.log(`Add to cart interaction time: ${addToCartTime}ms`);
    
    // Verify the interaction was successful
    const cartCount = await inventoryPage.getCartItemCount();
    expect(cartCount).toBe(1);
    
    // Measure navigation to cart performance
    const cartNavigationTime = await PerformanceUtils.measureInteractionTime(
      page,
      async () => {
        await inventoryPage.goToCart();
      }
    );
    
    console.log(`Cart navigation time: ${cartNavigationTime}ms`);
    
    // Verify navigation was successful
    const currentUrl = inventoryPage.getCurrentUrl();
    expect(currentUrl).toContain('cart');
    
    // Document performance characteristics
    expect(addToCartTime).toBeGreaterThan(0);
    expect(cartNavigationTime).toBeGreaterThan(0);
  });

  test('should compare performance with standard user baseline', async ({ page }) => {
    // First, measure performance_glitch_user
    const glitchUserMetrics = await PerformanceUtils.measureLoginPerformance(
      page,
      performanceGlitchUser.username,
      performanceGlitchUser.password
    );
    
    // Logout
    await inventoryPage.logout();
    
    // Now measure standard user for comparison
    const standardUser = TestDataManager.getUserByType(UserType.STANDARD);
    if (!standardUser) {
      throw new Error('Standard user not found in test data');
    }
    
    const standardUserMetrics = await PerformanceUtils.measureLoginPerformance(
      page,
      standardUser.username,
      standardUser.password
    );
    
    // Compare performance
    const performanceDifference = glitchUserMetrics.totalTime - standardUserMetrics.totalTime;
    const performanceRatio = glitchUserMetrics.totalTime / standardUserMetrics.totalTime;
    
    console.log('Performance Comparison:');
    console.log(`Standard User Total Time: ${standardUserMetrics.totalTime}ms`);
    console.log(`Performance Glitch User Total Time: ${glitchUserMetrics.totalTime}ms`);
    console.log(`Difference: ${performanceDifference}ms`);
    console.log(`Ratio: ${performanceRatio.toFixed(2)}x`);
    
    // Performance glitch user should be slower than standard user
    expect(glitchUserMetrics.totalTime).toBeGreaterThanOrEqual(standardUserMetrics.totalTime);
    
    // Both should be successful
    expect(glitchUserMetrics.isSuccess).toBe(true);
    expect(standardUserMetrics.isSuccess).toBe(true);
  });

  test('should measure multiple interactions and calculate statistics', async ({ page }) => {
    // Login first
    await loginPage.login(performanceGlitchUser.username, performanceGlitchUser.password);
    await loginPage.waitForLoginResult();
    
    expect(await inventoryPage.isLoaded()).toBe(true);
    
    // Get products for testing
    const productNames = await inventoryPage.getProductNames();
    expect(productNames.length).toBeGreaterThan(2);
    
    // Measure multiple add-to-cart interactions
    const interactionTimes: number[] = [];
    
    for (let i = 0; i < Math.min(3, productNames.length); i++) {
      const interactionTime = await PerformanceUtils.measureInteractionTime(
        page,
        async () => {
          await inventoryPage.addProductToCart(productNames[i]);
        }
      );
      
      interactionTimes.push(interactionTime);
      console.log(`Add to cart ${i + 1} time: ${interactionTime}ms`);
    }
    
    // Calculate statistics
    const stats = PerformanceUtils.calculatePerformanceStatistics(interactionTimes);
    
    console.log('Interaction Performance Statistics:');
    console.log(`- Count: ${stats.count}`);
    console.log(`- Average: ${stats.average.toFixed(2)}ms`);
    console.log(`- Min: ${stats.min}ms`);
    console.log(`- Max: ${stats.max}ms`);
    console.log(`- Median: ${stats.median}ms`);
    console.log(`- 95th Percentile: ${stats.p95}ms`);
    console.log(`- Standard Deviation: ${stats.standardDeviation.toFixed(2)}ms`);
    
    // Verify all interactions were successful
    const finalCartCount = await inventoryPage.getCartItemCount();
    expect(finalCartCount).toBe(interactionTimes.length);
    
    // Verify statistics are reasonable
    expect(stats.count).toBe(interactionTimes.length);
    expect(stats.average).toBeGreaterThan(0);
    expect(stats.min).toBeGreaterThan(0);
    expect(stats.max).toBeGreaterThanOrEqual(stats.min);
  });

  test('should handle performance issues gracefully', async ({ page }) => {
    // Set a reasonable timeout for performance glitch user
    page.setDefaultTimeout(30000); // 30 seconds
    
    // Measure login with extended timeout
    const loginMetrics = await PerformanceUtils.measureLoginPerformance(
      page,
      performanceGlitchUser.username,
      performanceGlitchUser.password
    );
    
    // Verify login eventually succeeds despite performance issues
    expect(loginMetrics.isSuccess).toBe(true);
    
    // Verify we can still perform basic operations
    expect(await inventoryPage.isLoaded()).toBe(true);
    
    const productCount = await inventoryPage.getProductCount();
    expect(productCount).toBeGreaterThan(0);
    
    // Try to add a product with patience
    const productNames = await inventoryPage.getProductNames();
    await inventoryPage.addProductToCart(productNames[0]);
    
    // Verify cart operation succeeded
    const cartCount = await inventoryPage.getCartItemCount();
    expect(cartCount).toBe(1);
    
    console.log(`Performance glitch user handled gracefully with ${loginMetrics.totalTime}ms login time`);
  });

  test('should document performance characteristics for reporting', async ({ page }) => {
    // Measure comprehensive performance metrics
    const loginMetrics = await PerformanceUtils.measureLoginPerformance(
      page,
      performanceGlitchUser.username,
      performanceGlitchUser.password
    );
    
    // Create a performance report
    const report = {
      userType: 'performance_glitch_user',
      testTimestamp: new Date().toISOString(),
      loginMetrics,
      thresholds: performanceThresholds,
      assessment: PerformanceUtils.assessPerformance(loginMetrics, performanceThresholds)
    };
    
    // Log comprehensive report
    console.log('=== Performance Glitch User Report ===');
    console.log(JSON.stringify(report, null, 2));
    
    // Verify report contains expected data
    expect(report.userType).toBe('performance_glitch_user');
    expect(report.loginMetrics.username).toBe(performanceGlitchUser.username);
    expect(report.loginMetrics.isSuccess).toBe(true);
    expect(report.assessment.overallRating).toMatch(/good|fair|poor/);
    
    // The test documents the performance characteristics
    // Success is measured by completing the operations, not by speed
    expect(await inventoryPage.isLoaded()).toBe(true);
  });
});