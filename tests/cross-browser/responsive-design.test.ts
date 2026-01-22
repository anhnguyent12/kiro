/**
 * Responsive design tests for Saucedemo automation
 * Tests layout and functionality across different viewport sizes and devices
 */

import { test, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { InventoryPage } from '@pages/InventoryPage';
import { TestDataManager } from '@data/TestDataManager';
import { 
  responsiveViewports, 
  getViewportsByCategory, 
  getBreakpointForWidth,
  ResponsiveTestUtils
} from '@config/responsive-config';

const validUser = TestDataManager.getUsers().find(user => user.userType === 'standard_user')!;

test.describe('Responsive design tests', () => {
  let loginPage: LoginPage;
  let inventoryPage: InventoryPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    inventoryPage = new InventoryPage(page);
  });

  test.describe('Login page responsive layout', () => {
    const testViewports = [
      responsiveViewports.find(v => v.name === 'iPhone 12')!,
      responsiveViewports.find(v => v.name === 'iPad')!,
      responsiveViewports.find(v => v.name === 'Desktop Medium')!
    ];

    testViewports.forEach(viewport => {
      test(`Login form layout on ${viewport.name}`, async ({ page }) => {
        await ResponsiveTestUtils.setViewport(page, viewport);
        await loginPage.navigate();

        // Check if login form is visible and properly sized
        const loginForm = page.locator('.login_wrapper');
        await expect(loginForm).toBeVisible();

        // Get form bounds
        const formBounds = await ResponsiveTestUtils.getElementBounds(page, '.login_wrapper');
        const viewportInfo = await ResponsiveTestUtils.getViewportInfo(page);

        expect(formBounds).toBeTruthy();
        
        // Form should not overflow viewport
        expect(formBounds!.right).toBeLessThanOrEqual(viewportInfo.width);
        expect(formBounds!.bottom).toBeLessThanOrEqual(viewportInfo.height);

        // Check input field sizes
        const usernameField = page.locator('[data-test="username"]');
        const passwordField = page.locator('[data-test="password"]');
        const loginButton = page.locator('[data-test="login-button"]');

        await expect(usernameField).toBeVisible();
        await expect(passwordField).toBeVisible();
        await expect(loginButton).toBeVisible();

        // Check minimum touch target size for mobile
        if (viewport.isMobile) {
          const buttonBounds = await ResponsiveTestUtils.getElementBounds(page, '[data-test="login-button"]');
          expect(buttonBounds!.width).toBeGreaterThanOrEqual(44);
          expect(buttonBounds!.height).toBeGreaterThanOrEqual(44);
        }

        // Test form functionality
        await usernameField.fill(validUser.username);
        await passwordField.fill(validUser.password);
        await loginButton.click();

        await expect(page).toHaveURL(/.*inventory.html/);
      });

      test(`Login form typography on ${viewport.name}`, async ({ page }) => {
        await ResponsiveTestUtils.setViewport(page, viewport);
        await loginPage.navigate();

        // Check font sizes are appropriate for viewport
        const logoFontSize = await page.evaluate(() => {
          const element = document.querySelector('.login_logo');
          return element ? parseInt(window.getComputedStyle(element).fontSize) : 0;
        });

        const inputFontSize = await page.evaluate(() => {
          const element = document.querySelector('[data-test="username"]');
          return element ? parseInt(window.getComputedStyle(element).fontSize) : 0;
        });

        // Font sizes should be readable
        if (viewport.isMobile) {
          expect(logoFontSize).toBeGreaterThanOrEqual(16);
          expect(inputFontSize).toBeGreaterThanOrEqual(14);
        } else {
          expect(logoFontSize).toBeGreaterThanOrEqual(18);
          expect(inputFontSize).toBeGreaterThanOrEqual(14);
        }
      });
    });
  });

  test.describe('Inventory page responsive layout', () => {
    test.beforeEach(async () => {
      await loginPage.navigate();
      await loginPage.login(validUser.username, validUser.password);
      await expect(inventoryPage.isLoaded()).resolves.toBe(true);
    });

    const testViewports = getViewportsByCategory('mobile').slice(0, 2)
      .concat(getViewportsByCategory('tablet').slice(0, 1))
      .concat(getViewportsByCategory('desktop').slice(0, 2));

    testViewports.forEach(viewport => {
      test(`Product grid layout on ${viewport.name}`, async ({ page }) => {
        await ResponsiveTestUtils.setViewport(page, viewport);
        await page.reload();
        await page.waitForLoadState('networkidle');

        // Check product grid
        const productGrid = page.locator('.inventory_list');
        await expect(productGrid).toBeVisible();

        // Get all product items
        const productItems = page.locator('.inventory_item');
        const itemCount = await productItems.count();
        expect(itemCount).toBeGreaterThan(0);

        // Check if products are arranged properly
        const gridBounds = await ResponsiveTestUtils.getElementBounds(page, '.inventory_list');
        const viewportInfo = await ResponsiveTestUtils.getViewportInfo(page);

        expect(gridBounds!.right).toBeLessThanOrEqual(viewportInfo.width);

        // Check individual product items
        for (let i = 0; i < Math.min(itemCount, 3); i++) {
          const item = productItems.nth(i);
          await expect(item).toBeVisible();

          const itemBounds = await ResponsiveTestUtils.getElementBounds(page, `.inventory_item:nth-child(${i + 1})`);
          
          // Item should not overflow
          expect(itemBounds!.right).toBeLessThanOrEqual(viewportInfo.width);
          
          // Check if item has reasonable size
          expect(itemBounds!.width).toBeGreaterThan(100);
          expect(itemBounds!.height).toBeGreaterThan(100);
        }
      });

      test(`Navigation and header on ${viewport.name}`, async ({ page }) => {
        await ResponsiveTestUtils.setViewport(page, viewport);
        await page.reload();
        await page.waitForLoadState('networkidle');

        // Check header elements
        const header = page.locator('.header_container');
        await expect(header).toBeVisible();

        const menuButton = page.locator('#react-burger-menu-btn');
        const cartIcon = page.locator('.shopping_cart_link');
        const appLogo = page.locator('.app_logo');

        await expect(menuButton).toBeVisible();
        await expect(cartIcon).toBeVisible();
        await expect(appLogo).toBeVisible();

        // Check if elements are properly positioned
        const headerBounds = await ResponsiveTestUtils.getElementBounds(page, '.header_container');
        const viewportInfo = await ResponsiveTestUtils.getViewportInfo(page);

        expect(headerBounds!.width).toBeLessThanOrEqual(viewportInfo.width);

        // Test menu functionality on mobile
        if (viewport.isMobile) {
          await menuButton.click();
          
          const sideMenu = page.locator('.bm-menu');
          await expect(sideMenu).toBeVisible();
          
          // Check menu items
          const logoutLink = page.locator('#logout_sidebar_link');
          await expect(logoutLink).toBeVisible();
          
          // Close menu
          const closeButton = page.locator('.bm-cross-button');
          await closeButton.click();
          await expect(sideMenu).not.toBeVisible();
        }
      });

      test(`Product interaction on ${viewport.name}`, async ({ page }) => {
        await ResponsiveTestUtils.setViewport(page, viewport);
        await page.reload();
        await page.waitForLoadState('networkidle');

        // Test add to cart functionality
        const firstProduct = page.locator('.inventory_item').first();
        const addToCartButton = firstProduct.locator('button[id*="add-to-cart"]');
        
        await expect(addToCartButton).toBeVisible();
        
        // Check button size for touch interaction
        if (viewport.isMobile) {
          const buttonBounds = await ResponsiveTestUtils.getElementBounds(page, 'button[id*="add-to-cart"]');
          expect(buttonBounds!.width).toBeGreaterThanOrEqual(44);
          expect(buttonBounds!.height).toBeGreaterThanOrEqual(44);
        }

        // Test button functionality
        await addToCartButton.click();
        
        // Check cart badge
        const cartBadge = page.locator('.shopping_cart_badge');
        await expect(cartBadge).toBeVisible();
        await expect(cartBadge).toHaveText('1');

        // Verify button text changed
        await expect(addToCartButton).toHaveText(/Remove/);
      });
    });
  });

  test.describe('Cross-viewport consistency', () => {
    test('Element visibility across all viewports', async ({ page }) => {
      await loginPage.navigate();

      // Test critical elements across all viewports
      const criticalSelectors = [
        '[data-test="username"]',
        '[data-test="password"]',
        '[data-test="login-button"]',
        '.login_logo'
      ];

      const testViewports = [
        responsiveViewports.find(v => v.name === 'iPhone SE')!,
        responsiveViewports.find(v => v.name === 'iPad')!,
        responsiveViewports.find(v => v.name === 'Desktop Medium')!
      ];

      for (const selector of criticalSelectors) {
        const visibilityResults = await ResponsiveTestUtils.testElementVisibilityAcrossViewports(
          page, 
          selector, 
          testViewports
        );

        // All elements should be visible across all tested viewports
        visibilityResults.forEach(result => {
          expect(result.isVisible).toBe(true);
        });
      }
    });

    test('Layout consistency across breakpoints', async ({ page }) => {
      await loginPage.navigate();
      await loginPage.login(validUser.username, validUser.password);

      const breakpointViewports = [
        responsiveViewports.find(v => v.width === 375)!, // Mobile
        responsiveViewports.find(v => v.width === 768)!, // Tablet
        responsiveViewports.find(v => v.width === 1024)!, // Desktop small
        responsiveViewports.find(v => v.width === 1366)! // Desktop medium
      ];

      const layoutSelectors = [
        '.header_container',
        '.inventory_list',
        '.inventory_item'
      ];

      for (const viewport of breakpointViewports) {
        await ResponsiveTestUtils.setViewport(page, viewport);
        await page.reload();
        await page.waitForLoadState('networkidle');

        const breakpoint = getBreakpointForWidth(viewport.width);
        console.log(`Testing layout at ${viewport.name} (${breakpoint?.name})`);

        const layoutResults = await ResponsiveTestUtils.checkResponsiveLayout(page, layoutSelectors);
        
        layoutResults.forEach(result => {
          if (!result.isResponsive) {
            console.warn(`Layout issues on ${viewport.name} for ${result.selector}:`, result.issues);
          }
          
          // Critical elements should be responsive
          if (result.selector === '.header_container') {
            expect(result.isResponsive).toBe(true);
          }
        });
      }
    });
  });

  test.describe('Touch interaction testing', () => {
    const mobileViewports = getViewportsByCategory('mobile').slice(0, 2);

    mobileViewports.forEach(viewport => {
      test(`Touch interactions on ${viewport.name}`, async ({ page }) => {
        await ResponsiveTestUtils.setViewport(page, viewport);
        await loginPage.navigate();

        // Test touch events on login form
        const usernameField = page.locator('[data-test="username"]');
        const passwordField = page.locator('[data-test="password"]');
        const loginButton = page.locator('[data-test="login-button"]');

        // Simulate touch interactions
        await usernameField.tap();
        await expect(usernameField).toBeFocused();

        await usernameField.fill(validUser.username);
        
        await passwordField.tap();
        await expect(passwordField).toBeFocused();

        await passwordField.fill(validUser.password);

        // Test button tap
        await loginButton.tap();
        await expect(page).toHaveURL(/.*inventory.html/);

        // Test inventory page touch interactions
        const firstProduct = page.locator('.inventory_item').first();
        const addToCartButton = firstProduct.locator('button[id*="add-to-cart"]');

        await addToCartButton.tap();
        
        const cartBadge = page.locator('.shopping_cart_badge');
        await expect(cartBadge).toBeVisible();
      });
    });
  });

  test.describe('Orientation change testing', () => {
    test('Layout adapts to orientation changes', async ({ page }) => {
      const mobileDevice = responsiveViewports.find(v => v.name === 'iPhone 12')!;
      const landscapeDevice = responsiveViewports.find(v => v.name === 'iPhone 12 Landscape')!;

      // Start in portrait
      await ResponsiveTestUtils.setViewport(page, mobileDevice);
      await loginPage.navigate();
      await loginPage.login(validUser.username, validUser.password);

      // Capture initial layout
      const portraitLayout = await ResponsiveTestUtils.getElementBounds(page, '.header_container');
      
      // Switch to landscape
      await ResponsiveTestUtils.setViewport(page, landscapeDevice);
      await page.waitForLoadState('networkidle');

      // Capture landscape layout
      const landscapeLayout = await ResponsiveTestUtils.getElementBounds(page, '.header_container');

      // Layout should adapt to new orientation
      expect(landscapeLayout!.width).toBeGreaterThan(portraitLayout!.width);
      
      // Elements should still be visible and functional
      const menuButton = page.locator('#react-burger-menu-btn');
      const cartIcon = page.locator('.shopping_cart_link');
      
      await expect(menuButton).toBeVisible();
      await expect(cartIcon).toBeVisible();

      // Test functionality in landscape
      const firstProduct = page.locator('.inventory_item').first();
      const addToCartButton = firstProduct.locator('button[id*="add-to-cart"]');
      
      await addToCartButton.click();
      
      const cartBadge = page.locator('.shopping_cart_badge');
      await expect(cartBadge).toBeVisible();
    });
  });

  test.describe('Performance on different viewports', () => {
    test('Page load performance across viewports', async ({ page }) => {
      const testViewports = [
        responsiveViewports.find(v => v.name === 'iPhone SE')!,
        responsiveViewports.find(v => v.name === 'Desktop Large')!
      ];

      for (const viewport of testViewports) {
        await ResponsiveTestUtils.setViewport(page, viewport);
        
        const startTime = Date.now();
        await loginPage.navigate();
        const loadTime = Date.now() - startTime;

        console.log(`Load time on ${viewport.name}: ${loadTime}ms`);
        
        // Should load within reasonable time
        expect(loadTime).toBeLessThan(10000);

        // Test interaction performance
        const interactionStart = Date.now();
        await page.locator('[data-test="username"]').fill('test');
        const interactionTime = Date.now() - interactionStart;

        console.log(`Interaction time on ${viewport.name}: ${interactionTime}ms`);
        expect(interactionTime).toBeLessThan(1000);
      }
    });
  });
});