/**
 * Cross-browser compatibility tests for Saucedemo automation
 * Tests core functionality across different browsers to ensure consistent behavior
 */

import { test, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { InventoryPage } from '@pages/InventoryPage';
import { TestDataManager } from '@data/TestDataManager';
import { desktopBrowsers } from '@config/cross-browser-config';

// Test data
const validUser = TestDataManager.getUsers().find(user => user.userType === 'standard_user')!;

test.describe('Cross-browser compatibility tests', () => {
  let loginPage: LoginPage;
  let inventoryPage: InventoryPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    inventoryPage = new InventoryPage(page);
  });

  test.describe('Basic functionality across browsers', () => {
    desktopBrowsers.forEach(browserConfig => {
      test(`Login functionality works on ${browserConfig.name}`, async ({ page, browserName }) => {
        // Skip if not the target browser
        if (browserName !== browserConfig.browserName) {
          test.skip();
        }

        // Navigate to login page
        await loginPage.navigate();
        await expect(loginPage.isLoaded()).resolves.toBe(true);

        // Perform login
        await loginPage.login(validUser.username, validUser.password);

        // Verify successful login and navigation to inventory
        await expect(inventoryPage.isLoaded()).resolves.toBe(true);
        
        // Verify URL contains inventory
        await expect(page).toHaveURL(/.*inventory.html/);
        
        // Verify page title
        await expect(page).toHaveTitle(/Swag Labs/);
      });

      test(`UI elements render correctly on ${browserConfig.name}`, async ({ page, browserName }) => {
        // Skip if not the target browser
        if (browserName !== browserConfig.browserName) {
          test.skip();
        }

        await loginPage.navigate();
        
        // Check login form elements are visible
        await expect(page.locator('[data-test="username"]')).toBeVisible();
        await expect(page.locator('[data-test="password"]')).toBeVisible();
        await expect(page.locator('[data-test="login-button"]')).toBeVisible();
        
        // Check logo is visible
        await expect(page.locator('.login_logo')).toBeVisible();
        
        // Check form styling is applied correctly
        const usernameInput = page.locator('[data-test="username"]');
        await expect(usernameInput).toHaveCSS('border-radius', /\d+px/);
        await expect(usernameInput).toHaveCSS('padding', /\d+px/);
      });

      test(`JavaScript functionality works on ${browserConfig.name}`, async ({ page, browserName }) => {
        // Skip if not the target browser
        if (browserName !== browserConfig.browserName) {
          test.skip();
        }

        await loginPage.navigate();
        
        // Test form validation JavaScript
        await page.locator('[data-test="login-button"]').click();
        
        // Should show error message for empty fields
        const errorMessage = page.locator('[data-test="error"]');
        await expect(errorMessage).toBeVisible();
        await expect(errorMessage).toContainText('Username is required');
        
        // Test input field interactions
        await page.locator('[data-test="username"]').fill('test');
        await page.locator('[data-test="username"]').clear();
        
        // Verify field is cleared
        await expect(page.locator('[data-test="username"]')).toHaveValue('');
      });
    });
  });

  test.describe('Browser-specific feature detection', () => {
    test('Local storage functionality', async ({ page }) => {
      await loginPage.navigate();
      
      // Test localStorage support
      const localStorageSupported = await page.evaluate(() => {
        try {
          localStorage.setItem('test', 'value');
          const value = localStorage.getItem('test');
          localStorage.removeItem('test');
          return value === 'value';
        } catch (e) {
          return false;
        }
      });
      
      expect(localStorageSupported).toBe(true);
    });

    test('Session storage functionality', async ({ page }) => {
      await loginPage.navigate();
      
      // Test sessionStorage support
      const sessionStorageSupported = await page.evaluate(() => {
        try {
          sessionStorage.setItem('test', 'value');
          const value = sessionStorage.getItem('test');
          sessionStorage.removeItem('test');
          return value === 'value';
        } catch (e) {
          return false;
        }
      });
      
      expect(sessionStorageSupported).toBe(true);
    });

    test('CSS3 features support', async ({ page }) => {
      await loginPage.navigate();
      
      // Test CSS3 transform support
      const css3Supported = await page.evaluate(() => {
        const element = document.createElement('div');
        element.style.transform = 'translateX(10px)';
        return element.style.transform !== '';
      });
      
      expect(css3Supported).toBe(true);
    });

    test('ES6 features support', async ({ page }) => {
      await loginPage.navigate();
      
      // Test ES6 arrow functions and const/let support
      const es6Supported = await page.evaluate(() => {
        try {
          // Test arrow functions
          const arrowFunc = () => 'test';
          
          // Test const/let
          const constVar = 'test';
          const letVar = 'test';
          
          // Test template literals
          const template = `Hello ${constVar}`;
          
          return arrowFunc() === 'test' && 
                 constVar === 'test' && 
                 letVar === 'test' && 
                 template === 'Hello test';
        } catch (e) {
          return false;
        }
      });
      
      expect(es6Supported).toBe(true);
    });
  });

  test.describe('Cross-browser form handling', () => {
    test('Form submission works across browsers', async ({ page }) => {
      await loginPage.navigate();
      
      // Fill form
      await page.locator('[data-test="username"]').fill(validUser.username);
      await page.locator('[data-test="password"]').fill(validUser.password);
      
      // Submit using Enter key
      await page.locator('[data-test="password"]').press('Enter');
      
      // Verify navigation
      await expect(page).toHaveURL(/.*inventory.html/);
    });

    test('Form validation works across browsers', async ({ page }) => {
      await loginPage.navigate();
      
      // Test empty form submission
      await page.locator('[data-test="login-button"]').click();
      await expect(page.locator('[data-test="error"]')).toBeVisible();
      
      // Test partial form submission
      await page.locator('[data-test="username"]').fill('test');
      await page.locator('[data-test="login-button"]').click();
      await expect(page.locator('[data-test="error"]')).toBeVisible();
      await expect(page.locator('[data-test="error"]')).toContainText('Password is required');
    });

    test('Input field behavior is consistent', async ({ page }) => {
      await loginPage.navigate();
      
      const usernameField = page.locator('[data-test="username"]');
      const passwordField = page.locator('[data-test="password"]');
      
      // Test focus behavior
      await usernameField.focus();
      await expect(usernameField).toBeFocused();
      
      // Test tab navigation
      await page.keyboard.press('Tab');
      await expect(passwordField).toBeFocused();
      
      // Test input behavior
      await usernameField.fill('test123');
      await expect(usernameField).toHaveValue('test123');
      
      // Test password field masking
      await passwordField.fill('password123');
      await expect(passwordField).toHaveAttribute('type', 'password');
    });
  });

  test.describe('Cross-browser navigation and routing', () => {
    test('URL navigation works consistently', async ({ page }) => {
      // Test direct URL navigation
      await page.goto('https://www.saucedemo.com/inventory.html');
      
      // Should redirect to login if not authenticated
      await expect(page).toHaveURL(/.*\//);
      
      // Login and test navigation
      await loginPage.login(validUser.username, validUser.password);
      await expect(page).toHaveURL(/.*inventory.html/);
      
      // Test back button
      await page.goBack();
      await page.goForward();
      await expect(page).toHaveURL(/.*inventory.html/);
    });

    test('Hash routing works across browsers', async ({ page }) => {
      await loginPage.navigate();
      await loginPage.login(validUser.username, validUser.password);
      
      // Test if application handles hash changes (if applicable)
      await page.evaluate(() => {
        window.location.hash = '#test';
      });
      
      const hash = await page.evaluate(() => window.location.hash);
      expect(hash).toBe('#test');
    });
  });

  test.describe('Cross-browser error handling', () => {
    test('Network error handling is consistent', async ({ page }) => {
      // Test with invalid credentials
      await loginPage.navigate();
      await loginPage.login('invalid_user', 'invalid_password');
      
      // Should show error message
      const errorMessage = page.locator('[data-test="error"]');
      await expect(errorMessage).toBeVisible();
      await expect(errorMessage).toContainText(/Username and password do not match/);
    });

    test('JavaScript error handling works', async ({ page }) => {
      await loginPage.navigate();
      
      // Monitor console errors
      const consoleErrors: string[] = [];
      page.on('console', msg => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });
      
      // Perform normal login flow
      await loginPage.login(validUser.username, validUser.password);
      await expect(inventoryPage.isLoaded()).resolves.toBe(true);
      
      // Should not have critical JavaScript errors
      const criticalErrors = consoleErrors.filter(error => 
        !error.includes('favicon') && // Ignore favicon errors
        !error.includes('analytics') && // Ignore analytics errors
        !error.includes('third-party') // Ignore third-party errors
      );
      
      expect(criticalErrors).toHaveLength(0);
    });
  });
});