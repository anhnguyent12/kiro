/**
 * Browser-specific tests for features that may behave differently across browsers
 * Tests browser-specific behaviors and workarounds
 */

import { test, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { InventoryPage } from '@pages/InventoryPage';
import { TestDataManager } from '@data/TestDataManager';

const validUser = TestDataManager.getUsers().find(user => user.userType === 'standard_user')!;

test.describe('Browser-specific behavior tests', () => {
  let loginPage: LoginPage;
  let inventoryPage: InventoryPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    inventoryPage = new InventoryPage(page);
  });

  test.describe('Chrome-specific tests', () => {
    test('Chrome autofill behavior', async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'Chrome-specific test');
      
      await loginPage.navigate();
      
      // Test autofill detection
      const usernameField = page.locator('[data-test="username"]');
      await usernameField.fill(validUser.username);
      
      // Verify autofill handling doesn't break functionality
      await loginPage.login(validUser.username, validUser.password);
      await expect(inventoryPage.isLoaded()).resolves.toBe(true);
    });

    test('Chrome DevTools console access', async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'Chrome-specific test');
      
      await loginPage.navigate();
      
      // Test console API availability
      const consoleAvailable = await page.evaluate(() => {
        return typeof console !== 'undefined' && 
               typeof console.log === 'function' &&
               typeof console.error === 'function';
      });
      
      expect(consoleAvailable).toBe(true);
    });

    test('Chrome performance API', async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'Chrome-specific test');
      
      await loginPage.navigate();
      
      // Test Performance API
      const performanceSupported = await page.evaluate(() => {
        return typeof performance !== 'undefined' && 
               typeof performance.now === 'function' &&
               typeof performance.mark === 'function';
      });
      
      expect(performanceSupported).toBe(true);
      
      // Test performance measurement
      const loadTime = await page.evaluate(() => {
        const start = performance.now();
        // Simulate some work
        for (let i = 0; i < 1000; i++) {
          Math.random();
        }
        return performance.now() - start;
      });
      
      expect(loadTime).toBeGreaterThan(0);
    });
  });

  test.describe('Firefox-specific tests', () => {
    test('Firefox form validation styling', async ({ page, browserName }) => {
      test.skip(browserName !== 'firefox', 'Firefox-specific test');
      
      await loginPage.navigate();
      
      // Firefox has specific form validation styling
      const usernameField = page.locator('[data-test="username"]');
      
      // Test required field validation
      await usernameField.focus();
      await usernameField.blur();
      
      // Verify field is still functional
      await usernameField.fill(validUser.username);
      await expect(usernameField).toHaveValue(validUser.username);
    });

    test('Firefox security features', async ({ page, browserName }) => {
      test.skip(browserName !== 'firefox', 'Firefox-specific test');
      
      await loginPage.navigate();
      
      // Test Firefox security context
      const securityInfo = await page.evaluate(() => {
        return {
          isSecureContext: window.isSecureContext,
          origin: window.location.origin,
          protocol: window.location.protocol
        };
      });
      
      expect(securityInfo.protocol).toBe('https:');
    });

    test('Firefox CSS Grid support', async ({ page, browserName }) => {
      test.skip(browserName !== 'firefox', 'Firefox-specific test');
      
      await loginPage.navigate();
      
      // Test CSS Grid support in Firefox
      const gridSupported = await page.evaluate(() => {
        const element = document.createElement('div');
        element.style.display = 'grid';
        return element.style.display === 'grid';
      });
      
      expect(gridSupported).toBe(true);
    });
  });

  test.describe('Safari/WebKit-specific tests', () => {
    test('Safari touch event handling', async ({ page, browserName }) => {
      test.skip(browserName !== 'webkit', 'Safari-specific test');
      
      await loginPage.navigate();
      
      // Test touch event support
      const touchSupported = await page.evaluate(() => {
        return 'ontouchstart' in window || 
               navigator.maxTouchPoints > 0 ||
               (window as any).DocumentTouch && document instanceof (window as any).DocumentTouch;
      });
      
      // Safari should support touch events
      expect(touchSupported).toBe(true);
    });

    test('Safari date input handling', async ({ page, browserName }) => {
      test.skip(browserName !== 'webkit', 'Safari-specific test');
      
      await loginPage.navigate();
      
      // Test date input support (if any date inputs exist)
      const dateInputSupported = await page.evaluate(() => {
        const input = document.createElement('input');
        input.type = 'date';
        return input.type === 'date';
      });
      
      expect(dateInputSupported).toBe(true);
    });

    test('Safari viewport handling', async ({ page, browserName }) => {
      test.skip(browserName !== 'webkit', 'Safari-specific test');
      
      await loginPage.navigate();
      
      // Test viewport meta tag handling
      const viewportInfo = await page.evaluate(() => {
        const viewport = document.querySelector('meta[name="viewport"]');
        return {
          hasViewport: !!viewport,
          content: viewport?.getAttribute('content') || '',
          innerWidth: window.innerWidth,
          innerHeight: window.innerHeight
        };
      });
      
      expect(viewportInfo.innerWidth).toBeGreaterThan(0);
      expect(viewportInfo.innerHeight).toBeGreaterThan(0);
    });

    test('Safari localStorage behavior', async ({ page, browserName }) => {
      test.skip(browserName !== 'webkit', 'Safari-specific test');
      
      await loginPage.navigate();
      
      // Test Safari's localStorage implementation
      const storageTest = await page.evaluate(() => {
        try {
          // Safari may have restrictions on localStorage in certain contexts
          localStorage.setItem('safari-test', 'value');
          const retrieved = localStorage.getItem('safari-test');
          localStorage.removeItem('safari-test');
          
          return {
            supported: true,
            canWrite: retrieved === 'value',
            quota: typeof navigator.storage !== 'undefined'
          };
        } catch (e) {
          return {
            supported: false,
            canWrite: false,
            quota: false,
            error: (e as Error).message
          };
        }
      });
      
      expect(storageTest.supported).toBe(true);
      expect(storageTest.canWrite).toBe(true);
    });
  });

  test.describe('Cross-browser workarounds', () => {
    test('Handle browser-specific selectors', async ({ page }) => {
      await loginPage.navigate();
      
      // Use browser-specific selectors if needed
      const selector = '[data-test="username"]';
      const element = page.locator(selector);
      
      await expect(element).toBeVisible();
      await element.fill('test');
      await expect(element).toHaveValue('test');
    });

    test('Handle browser-specific timing', async ({ page }) => {
      await loginPage.navigate();
      
      // Different browsers may need different wait strategies
      await page.waitForLoadState('networkidle');
      
      // Verify page is ready
      await expect(page.locator('[data-test="login-button"]')).toBeVisible();
    });

    test('Handle browser-specific form submission', async ({ page, browserName }) => {
      await loginPage.navigate();
      
      await page.locator('[data-test="username"]').fill(validUser.username);
      await page.locator('[data-test="password"]').fill(validUser.password);
      
      // Different browsers may handle form submission differently
      if (browserName === 'webkit') {
        // Safari might need explicit button click
        await page.locator('[data-test="login-button"]').click();
      } else {
        // Other browsers can use Enter key
        await page.locator('[data-test="password"]').press('Enter');
      }
      
      await expect(page).toHaveURL(/.*inventory.html/);
    });
  });

  test.describe('Browser performance comparison', () => {
    test('Measure page load performance across browsers', async ({ page, browserName }) => {
      const startTime = Date.now();
      
      await loginPage.navigate();
      
      const loadTime = Date.now() - startTime;
      
      // Log performance for comparison
      console.log(`${browserName} page load time: ${loadTime}ms`);
      
      // Verify reasonable load time (should be under 10 seconds)
      expect(loadTime).toBeLessThan(10000);
      
      // Measure JavaScript execution time
      const jsPerformance = await page.evaluate(() => {
        const start = performance.now();
        
        // Simulate some JavaScript work
        let result = 0;
        for (let i = 0; i < 10000; i++) {
          result += Math.random();
        }
        
        return {
          executionTime: performance.now() - start,
          result: result > 0
        };
      });
      
      console.log(`${browserName} JS execution time: ${jsPerformance.executionTime}ms`);
      expect(jsPerformance.executionTime).toBeLessThan(1000);
      expect(jsPerformance.result).toBe(true);
    });
  });
});