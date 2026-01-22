import { test, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { InventoryPage } from '@pages/InventoryPage';
import { TestDataManager } from '@data/TestDataManager';
import { UserType } from '@data/types';
import { PerformanceUtils } from '@utils/PerformanceUtils';

test.describe('Specific User Types Unit Tests', () => {
  let loginPage: LoginPage;
  let inventoryPage: InventoryPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    inventoryPage = new InventoryPage(page);
    await loginPage.navigate();
  });

  test.describe('Standard User Tests', () => {
    test('should allow standard_user normal functionality', async () => {
      const standardUser = TestDataManager.getUserByType(UserType.STANDARD);
      if (!standardUser) {
        throw new Error('Standard user not found in test data');
      }

      // Test login
      await loginPage.login(standardUser.username, standardUser.password);
      const loginSuccess = await loginPage.waitForLoginResult();
      expect(loginSuccess).toBe(true);

      // Verify on inventory page
      expect(await inventoryPage.isLoaded()).toBe(true);

      // Test product viewing
      const productCount = await inventoryPage.getProductCount();
      expect(productCount).toBeGreaterThan(0);

      const productNames = await inventoryPage.getProductNames();
      expect(productNames.length).toBeGreaterThan(0);

      // Test add to cart functionality
      const initialCartCount = await inventoryPage.getCartItemCount();
      await inventoryPage.addProductToCart(productNames[0]);
      const newCartCount = await inventoryPage.getCartItemCount();
      expect(newCartCount).toBe(initialCartCount + 1);

      // Test cart navigation
      await inventoryPage.goToCart();
      const currentUrl = inventoryPage.getCurrentUrl();
      expect(currentUrl).toContain('cart');

      // Navigate back to inventory
      await inventoryPage.navigate();
      expect(await inventoryPage.isLoaded()).toBe(true);

      // Test logout
      await inventoryPage.logout();
      expect(await loginPage.isLoaded()).toBe(true);
    });

    test('should have normal performance for standard_user', async ({ page }) => {
      const standardUser = TestDataManager.getUserByType(UserType.STANDARD);
      if (!standardUser) {
        throw new Error('Standard user not found in test data');
      }

      // Measure login performance
      const loginMetrics = await PerformanceUtils.measureLoginPerformance(
        page,
        standardUser.username,
        standardUser.password
      );

      // Verify login success
      expect(loginMetrics.isSuccess).toBe(true);
      expect(loginMetrics.hasError).toBe(false);

      // Standard user should have reasonable performance
      const thresholds = PerformanceUtils.getDefaultThresholds('standard');
      const assessment = PerformanceUtils.assessPerformance(loginMetrics, thresholds);

      console.log(`Standard user login time: ${loginMetrics.totalTime}ms`);
      console.log(`Performance rating: ${assessment.overallRating}`);

      // Standard user should generally have good performance
      expect(loginMetrics.totalTime).toBeGreaterThan(0);
      expect(loginMetrics.totalTime).toBeLessThan(10000); // Should be under 10 seconds
    });
  });

  test.describe('Problem User Tests', () => {
    test('should detect problem_user issue patterns', async () => {
      const problemUser = TestDataManager.getUserByType(UserType.PROBLEM);
      if (!problemUser) {
        throw new Error('Problem user not found in test data');
      }

      // Test login (should work)
      await loginPage.login(problemUser.username, problemUser.password);
      const loginSuccess = await loginPage.waitForLoginResult();
      expect(loginSuccess).toBe(true);

      // Verify on inventory page
      expect(await inventoryPage.isLoaded()).toBe(true);

      // Test for UI problems
      const brokenImages = await inventoryPage.getBrokenImages();
      const imagesLoadCorrectly = await inventoryPage.areImagesLoadedCorrectly();

      console.log(`Problem user - Broken images: ${brokenImages.length}`);
      console.log(`Problem user - Images load correctly: ${imagesLoadCorrectly}`);

      // Document the issues found (don't fail test, just document)
      const issues: string[] = [];
      
      if (brokenImages.length > 0) {
        issues.push(`Found ${brokenImages.length} broken images`);
      }
      
      if (!imagesLoadCorrectly) {
        issues.push('Some images are not loading correctly');
      }

      console.log('Problem user issues detected:', issues);

      // Verify basic functionality still works despite UI problems
      const productCount = await inventoryPage.getProductCount();
      expect(productCount).toBeGreaterThan(0);

      const productNames = await inventoryPage.getProductNames();
      expect(productNames.length).toBeGreaterThan(0);

      // Test that cart functionality still works
      const initialCartCount = await inventoryPage.getCartItemCount();
      await inventoryPage.addProductToCart(productNames[0]);
      const newCartCount = await inventoryPage.getCartItemCount();
      expect(newCartCount).toBe(initialCartCount + 1);

      // Test logout
      await inventoryPage.logout();
      expect(await loginPage.isLoaded()).toBe(true);
    });

    test('should handle problem_user UI issues gracefully', async () => {
      const problemUser = TestDataManager.getUserByType(UserType.PROBLEM);
      if (!problemUser) {
        throw new Error('Problem user not found in test data');
      }

      // Login
      await loginPage.login(problemUser.username, problemUser.password);
      expect(await loginPage.waitForLoginResult()).toBe(true);
      expect(await inventoryPage.isLoaded()).toBe(true);

      // Test that despite potential UI issues, core functionality works
      const productNames = await inventoryPage.getProductNames();
      expect(productNames.length).toBeGreaterThan(0);

      // Test multiple product additions
      let cartCount = await inventoryPage.getCartItemCount();
      const initialCount = cartCount;

      for (let i = 0; i < Math.min(3, productNames.length); i++) {
        await inventoryPage.addProductToCart(productNames[i]);
        const newCount = await inventoryPage.getCartItemCount();
        expect(newCount).toBe(cartCount + 1);
        cartCount = newCount;
      }

      // Verify final cart count
      expect(cartCount).toBe(initialCount + Math.min(3, productNames.length));

      // Test navigation to cart
      await inventoryPage.goToCart();
      expect(inventoryPage.getCurrentUrl()).toContain('cart');
    });
  });

  test.describe('Performance Glitch User Tests', () => {
    test('should measure performance_glitch_user timing characteristics', async ({ page }) => {
      const performanceGlitchUser = TestDataManager.getUserByType(UserType.PERFORMANCE_GLITCH);
      if (!performanceGlitchUser) {
        throw new Error('Performance glitch user not found in test data');
      }

      // Measure login performance
      const loginMetrics = await PerformanceUtils.measureLoginPerformance(
        page,
        performanceGlitchUser.username,
        performanceGlitchUser.password
      );

      // Verify login success despite performance issues
      expect(loginMetrics.isSuccess).toBe(true);
      expect(loginMetrics.hasError).toBe(false);

      // Performance glitch user should be noticeably slower
      console.log(`Performance glitch user login time: ${loginMetrics.totalTime}ms`);

      // Set appropriate thresholds for performance glitch user
      const thresholds = PerformanceUtils.getDefaultThresholds('performance_glitch');
      const assessment = PerformanceUtils.assessPerformance(loginMetrics, thresholds);

      console.log(`Performance assessment: ${assessment.overallRating}`);
      console.log(`Has warnings: ${assessment.hasWarnings}`);
      console.log(`Is acceptable: ${assessment.isAcceptable}`);

      // Performance glitch user should take longer than normal
      expect(loginMetrics.totalTime).toBeGreaterThan(1000); // Should be at least 1 second
      
      // But should still complete within reasonable time
      expect(loginMetrics.totalTime).toBeLessThan(30000); // Should be under 30 seconds
    });

    test('should measure interaction timing for performance_glitch_user', async ({ page }) => {
      const performanceGlitchUser = TestDataManager.getUserByType(UserType.PERFORMANCE_GLITCH);
      if (!performanceGlitchUser) {
        throw new Error('Performance glitch user not found in test data');
      }

      // Login first
      await loginPage.login(performanceGlitchUser.username, performanceGlitchUser.password);
      expect(await loginPage.waitForLoginResult()).toBe(true);
      expect(await inventoryPage.isLoaded()).toBe(true);

      // Measure page load performance
      const pageMetrics = await PerformanceUtils.measurePageLoadTime(page);
      console.log(`Page load time: ${pageMetrics.totalLoadTime}ms`);

      // Measure interaction times
      const productNames = await inventoryPage.getProductNames();
      expect(productNames.length).toBeGreaterThan(0);

      const interactionTimes: number[] = [];

      // Measure multiple add-to-cart interactions
      for (let i = 0; i < Math.min(2, productNames.length); i++) {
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
      if (interactionTimes.length > 0) {
        const stats = PerformanceUtils.calculatePerformanceStatistics(interactionTimes);
        
        console.log('Interaction Performance Statistics:');
        console.log(`- Average: ${stats.average.toFixed(2)}ms`);
        console.log(`- Min: ${stats.min}ms`);
        console.log(`- Max: ${stats.max}ms`);

        // Performance glitch user interactions should be measurably slow
        expect(stats.average).toBeGreaterThan(100); // Should be at least 100ms on average
        expect(stats.min).toBeGreaterThan(0);
      }

      // Verify cart functionality still works
      const cartCount = await inventoryPage.getCartItemCount();
      expect(cartCount).toBe(interactionTimes.length);
    });

    test('should compare performance_glitch_user with standard baseline', async ({ page }) => {
      // Test performance glitch user first
      const performanceGlitchUser = TestDataManager.getUserByType(UserType.PERFORMANCE_GLITCH);
      if (!performanceGlitchUser) {
        throw new Error('Performance glitch user not found in test data');
      }

      const glitchMetrics = await PerformanceUtils.measureLoginPerformance(
        page,
        performanceGlitchUser.username,
        performanceGlitchUser.password
      );

      // Logout and test standard user
      await inventoryPage.logout();

      const standardUser = TestDataManager.getUserByType(UserType.STANDARD);
      if (!standardUser) {
        throw new Error('Standard user not found in test data');
      }

      const standardMetrics = await PerformanceUtils.measureLoginPerformance(
        page,
        standardUser.username,
        standardUser.password
      );

      // Compare performance
      const performanceRatio = glitchMetrics.totalTime / standardMetrics.totalTime;
      
      console.log(`Standard user time: ${standardMetrics.totalTime}ms`);
      console.log(`Performance glitch user time: ${glitchMetrics.totalTime}ms`);
      console.log(`Performance ratio: ${performanceRatio.toFixed(2)}x`);

      // Performance glitch user should be slower
      expect(glitchMetrics.totalTime).toBeGreaterThanOrEqual(standardMetrics.totalTime);
      
      // Both should succeed
      expect(glitchMetrics.isSuccess).toBe(true);
      expect(standardMetrics.isSuccess).toBe(true);

      // Document the performance difference
      expect(performanceRatio).toBeGreaterThan(1); // Should be at least as slow as standard
    });
  });

  test.describe('Locked Out User Tests', () => {
    test('should deny locked_out_user access', async () => {
      const lockedOutUser = TestDataManager.getUserByType(UserType.LOCKED_OUT);
      if (!lockedOutUser) {
        throw new Error('Locked out user not found in test data');
      }

      // Attempt login
      await loginPage.login(lockedOutUser.username, lockedOutUser.password);

      // Should not succeed
      const loginSuccess = await loginPage.waitForLoginResult();
      expect(loginSuccess).toBe(false);

      // Should show error message
      expect(await loginPage.isErrorMessageDisplayed()).toBe(true);

      const errorMessage = await loginPage.getErrorMessage();
      expect(errorMessage).toContain('locked out');

      // Should still be on login page
      expect(await loginPage.isLoaded()).toBe(true);

      // Should not be able to access inventory page directly
      await inventoryPage.navigate();
      expect(await loginPage.isLoaded()).toBe(true); // Should redirect back to login
    });

    test('should handle locked_out_user error message correctly', async () => {
      const lockedOutUser = TestDataManager.getUserByType(UserType.LOCKED_OUT);
      if (!lockedOutUser) {
        throw new Error('Locked out user not found in test data');
      }

      // Attempt login
      await loginPage.login(lockedOutUser.username, lockedOutUser.password);

      // Wait for error message
      await expect(async () => {
        expect(await loginPage.isErrorMessageDisplayed()).toBe(true);
      }).toPass({ timeout: 5000 });

      // Verify error message content
      const errorMessage = await loginPage.getErrorMessage();
      expect(errorMessage).toBeTruthy();
      expect(errorMessage.toLowerCase()).toContain('locked');

      // Test error message clearing
      await loginPage.clearErrorMessage();
      expect(await loginPage.isErrorMessageDisplayed()).toBe(false);

      // Verify form is still functional after error
      expect(await loginPage.isLoginFormVisible()).toBe(true);
      expect(await loginPage.isLoginButtonEnabled()).toBe(true);
    });

    test('should prevent locked_out_user from accessing protected pages', async () => {
      const lockedOutUser = TestDataManager.getUserByType(UserType.LOCKED_OUT);
      if (!lockedOutUser) {
        throw new Error('Locked out user not found in test data');
      }

      // Try to access inventory page directly without login
      await inventoryPage.navigate();
      expect(await loginPage.isLoaded()).toBe(true); // Should redirect to login

      // Try login (should fail)
      await loginPage.login(lockedOutUser.username, lockedOutUser.password);
      expect(await loginPage.waitForLoginResult()).toBe(false);

      // Try to access inventory page after failed login
      await inventoryPage.navigate();
      expect(await loginPage.isLoaded()).toBe(true); // Should still redirect to login

      // Verify no access to protected functionality
      expect(await inventoryPage.isLoaded()).toBe(false);
    });
  });

  test.describe('Cross-User Comparison Tests', () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    test('should compare all user types functionality', async ({ page }) => {
      const users = [
        { user: TestDataManager.getUserByType(UserType.STANDARD), type: 'standard', shouldLogin: true },
        { user: TestDataManager.getUserByType(UserType.PROBLEM), type: 'problem', shouldLogin: true },
        { user: TestDataManager.getUserByType(UserType.PERFORMANCE_GLITCH), type: 'performance_glitch', shouldLogin: true },
        { user: TestDataManager.getUserByType(UserType.LOCKED_OUT), type: 'locked_out', shouldLogin: false }
      ];

      const results: any[] = [];

      for (const { user, type, shouldLogin } of users) {
        if (!user) {
          console.warn(`${type} user not found in test data`);
          continue;
        }

        console.log(`\n=== Testing ${type} user ===`);

        // Navigate to login page
        await loginPage.navigate();

        // Attempt login
        await loginPage.login(user.username, user.password);
        const loginSuccess = await loginPage.waitForLoginResult();

        const result: any = {
          userType: type,
          username: user.username,
          expectedLogin: shouldLogin,
          actualLogin: loginSuccess,
          loginMatches: loginSuccess === shouldLogin,
          canViewProducts: false,
          canAccessInventory: false,
          canLogout: false,
          hasErrorMessage: false,
          staysOnLoginPage: false
        };

        if (shouldLogin && loginSuccess) {
          // Test basic functionality for users who should be able to login
          result.canViewProducts = await inventoryPage.getProductCount() > 0;
          result.canAccessInventory = await inventoryPage.isLoaded();
          
          // Test logout
          await inventoryPage.logout();
          result.canLogout = await loginPage.isLoaded();
        } else if (!shouldLogin && !loginSuccess) {
          // Verify error handling for locked out user
          result.hasErrorMessage = await loginPage.isErrorMessageDisplayed();
          result.staysOnLoginPage = await loginPage.isLoaded();
        }

        results.push(result);
        console.log(`${type} user result:`, result);
      }

      // Verify all users behaved as expected
      results.forEach(result => {
        expect(result.loginMatches).toBe(true);
        
        if (result.expectedLogin) {
          expect(result.canViewProducts).toBe(true);
          expect(result.canAccessInventory).toBe(true);
          expect(result.canLogout).toBe(true);
        } else {
          expect(result.hasErrorMessage).toBe(true);
          expect(result.staysOnLoginPage).toBe(true);
        }
      });

      console.log('\n=== User Comparison Summary ===');
      console.log(JSON.stringify(results, null, 2));
    });
  });
});