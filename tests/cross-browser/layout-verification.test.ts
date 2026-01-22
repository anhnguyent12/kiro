/**
 * Layout verification tests for responsive design
 * Comprehensive testing of layout behavior across different screen sizes
 */

import { test, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { TestDataManager } from '@data/TestDataManager';
import { 
  responsiveViewports, 
  ResponsiveTestUtils,
  ViewportConfig,
  getViewportsByCategory
} from '@config/responsive-config';

// Constants for better maintainability
const LAYOUT_CONSTANTS = {
  MIN_TOUCH_TARGET_SIZE: 44, // WCAG recommendation
  MIN_FONT_SIZE_MOBILE: 14,
  MIN_FONT_SIZE_DESKTOP: 12,
  MIN_LINE_HEIGHT_RATIO: 1.2,
  POSITION_TOLERANCE: 10,
  OVERLAP_TOLERANCE: 5
} as const;

// Test data
const validUser = TestDataManager.getUsers().find(user => user.userType === 'standard_user')!;

// Helper interfaces for better type safety
interface GridAnalysisResult {
  viewport: string;
  width: number;
  itemsPerRow: number;
  totalItems: number;
  itemPositions: ElementPosition[];
}

interface ElementPosition {
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TouchTargetTest {
  selector: string;
  name: string;
  minWidth?: number;
  minHeight?: number;
}

interface TypographyTest {
  selector: string;
  name: string;
  minMobile: number;
  minDesktop: number;
}

test.describe('Layout verification tests', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  // Helper methods for better code organization
  class LayoutTestHelpers {
    static async analyzeProductGrid(page: any, viewport: ViewportConfig): Promise<GridAnalysisResult> {
      await ResponsiveTestUtils.setViewport(page, viewport);
      await page.reload();
      await page.waitForLoadState('networkidle');

      const productItems = page.locator('.inventory_item');
      const itemCount = await productItems.count();
      
      const itemPositions: ElementPosition[] = [];
      const maxItemsToCheck = Math.min(itemCount, 6);
      
      for (let i = 0; i < maxItemsToCheck; i++) {
        const bounds = await ResponsiveTestUtils.getElementBounds(page, `.inventory_item:nth-child(${i + 1})`);
        if (bounds) {
          itemPositions.push({
            index: i,
            x: bounds.x,
            y: bounds.y,
            width: bounds.width,
            height: bounds.height
          });
        }
      }

      // Calculate items per row
      let itemsPerRow = 1;
      if (itemPositions.length > 1) {
        const firstRowY = itemPositions[0].y;
        itemsPerRow = itemPositions.filter(pos => 
          Math.abs(pos.y - firstRowY) < LAYOUT_CONSTANTS.POSITION_TOLERANCE
        ).length;
      }

      return {
        viewport: viewport.name,
        width: viewport.width,
        itemsPerRow,
        totalItems: itemCount,
        itemPositions
      };
    }

    static validateGridResponsiveness(results: GridAnalysisResult[]): void {
      const [mobile, tablet, desktop] = results;
      
      // Verify grid responsiveness expectations
      expect(mobile.itemsPerRow).toBeLessThanOrEqual(2); // Mobile: 1-2 items per row
      expect(tablet.itemsPerRow).toBeGreaterThanOrEqual(2); // Tablet: 2+ items per row  
      expect(desktop.itemsPerRow).toBeGreaterThanOrEqual(3); // Desktop: 3+ items per row
    }

    static validateNoOverlap(positions: ElementPosition[]): void {
      for (let i = 0; i < positions.length - 1; i++) {
        const current = positions[i];
        const next = positions[i + 1];
        
        // Check for horizontal overlap (same row)
        if (Math.abs(current.y - next.y) < LAYOUT_CONSTANTS.POSITION_TOLERANCE) {
          expect(current.x + current.width).toBeLessThanOrEqual(
            next.x + LAYOUT_CONSTANTS.OVERLAP_TOLERANCE
          );
        }
      }
    }

    static async validateTouchTargets(
      page: any, 
      targets: TouchTargetTest[], 
      viewport: ViewportConfig
    ): Promise<void> {
      await ResponsiveTestUtils.setViewport(page, viewport);
      await page.reload();

      for (const target of targets) {
        const element = page.locator(target.selector).first();
        if (await element.isVisible()) {
          const bounds = await ResponsiveTestUtils.getElementBounds(page, target.selector);
          
          const minWidth = target.minWidth || LAYOUT_CONSTANTS.MIN_TOUCH_TARGET_SIZE;
          const minHeight = target.minHeight || LAYOUT_CONSTANTS.MIN_TOUCH_TARGET_SIZE;
          
          expect(bounds!.width, `${target.name} width should be at least ${minWidth}px`)
            .toBeGreaterThanOrEqual(minWidth);
          expect(bounds!.height, `${target.name} height should be at least ${minHeight}px`)
            .toBeGreaterThanOrEqual(minHeight);
        }
      }
    }

    static async validateTypography(
      page: any,
      elements: TypographyTest[],
      viewport: ViewportConfig
    ): Promise<void> {
      await ResponsiveTestUtils.setViewport(page, viewport);
      await page.reload();

      for (const element of elements) {
        const fontSize = await page.evaluate((selector: string) => {
          const el = document.querySelector(selector);
          return el ? parseInt(window.getComputedStyle(el).fontSize) : 0;
        }, element.selector);

        const minSize = viewport.isMobile ? element.minMobile : element.minDesktop;
        expect(fontSize, `${element.name} font size should be at least ${minSize}px`)
          .toBeGreaterThanOrEqual(minSize);
      }
    }
  }

  test.describe('Grid system verification', () => {
    test('Product grid adapts to different screen sizes', async ({ page }) => {
      await loginPage.navigate();
      await loginPage.login(validUser.username, validUser.password);

      const viewportsToTest = [
        responsiveViewports.find(v => v.name === 'iPhone SE')!, // 375px
        responsiveViewports.find(v => v.name === 'iPad')!, // 768px
        responsiveViewports.find(v => v.name === 'Desktop Medium')! // 1366px
      ];

      const gridResults: GridAnalysisResult[] = [];

      // Analyze grid behavior across viewports
      for (const viewport of viewportsToTest) {
        const result = await LayoutTestHelpers.analyzeProductGrid(page, viewport);
        gridResults.push(result);
        console.log(`${viewport.name} (${viewport.width}px): ${result.itemsPerRow} items per row`);
      }

      // Validate responsiveness
      LayoutTestHelpers.validateGridResponsiveness(gridResults);

      // Validate no overlapping items
      gridResults.forEach(result => {
        LayoutTestHelpers.validateNoOverlap(result.itemPositions);
      });
    });

    test('Header layout adapts correctly', async ({ page }) => {
      await loginPage.navigate();
      await loginPage.login(validUser.username, validUser.password);

      const headerElements = [
        { selector: '#react-burger-menu-btn', name: 'Menu Button' },
        { selector: '.app_logo', name: 'App Logo' },
        { selector: '.shopping_cart_link', name: 'Cart Icon' }
      ];

      const testViewports = [
        responsiveViewports.find(v => v.name === 'iPhone SE')!,
        responsiveViewports.find(v => v.name === 'Desktop Large')!
      ];

      for (const viewport of testViewports) {
        await ResponsiveTestUtils.setViewport(page, viewport);
        await page.reload();
        await page.waitForLoadState('networkidle');

        console.log(`Testing header layout on ${viewport.name}`);

        // Check all header elements are visible
        for (const element of headerElements) {
          const locator = page.locator(element.selector);
          await expect(locator).toBeVisible();

          const bounds = await ResponsiveTestUtils.getElementBounds(page, element.selector);
          const viewportInfo = await ResponsiveTestUtils.getViewportInfo(page);

          // Element should be within viewport
          expect(bounds!.x).toBeGreaterThanOrEqual(0);
          expect(bounds!.y).toBeGreaterThanOrEqual(0);
          expect(bounds!.right).toBeLessThanOrEqual(viewportInfo.width);

          console.log(`${element.name}: x=${bounds!.x}, width=${bounds!.width}`);
        }

        // Check header layout order (menu, logo, cart)
        const menuBounds = await ResponsiveTestUtils.getElementBounds(page, '#react-burger-menu-btn');
        const logoBounds = await ResponsiveTestUtils.getElementBounds(page, '.app_logo');
        const cartBounds = await ResponsiveTestUtils.getElementBounds(page, '.shopping_cart_link');

        // Menu should be on the left
        expect(menuBounds!.x).toBeLessThan(logoBounds!.x);
        // Cart should be on the right
        expect(cartBounds!.x).toBeGreaterThan(logoBounds!.x);
      }
    });
  });

  test.describe('Typography and spacing verification', () => {
    test('Font sizes scale appropriately', async ({ page }) => {
      await loginPage.navigate();

      const typographyElements: TypographyTest[] = [
        { selector: '.login_logo', name: 'Login Logo', minMobile: 16, minDesktop: 20 },
        { selector: '[data-test="username"]', name: 'Input Field', minMobile: 14, minDesktop: 14 },
        { selector: '[data-test="login-button"]', name: 'Button Text', minMobile: 14, minDesktop: 16 }
      ];

      const testViewports = [
        responsiveViewports.find(v => v.name === 'iPhone SE')!,
        responsiveViewports.find(v => v.name === 'Desktop Large')!
      ];

      // Test typography across viewports
      for (const viewport of testViewports) {
        console.log(`Testing typography on ${viewport.name}`);
        await LayoutTestHelpers.validateTypography(page, typographyElements, viewport);
      }
    });

    test('Spacing and margins are consistent', async ({ page }) => {
      await loginPage.navigate();
      await loginPage.login(validUser.username, validUser.password);

      const spacingElements = [
        '.inventory_item',
        '.header_container',
        '.inventory_list'
      ];

      const testViewports = [
        responsiveViewports.find(v => v.name === 'iPhone 12')!,
        responsiveViewports.find(v => v.name === 'Desktop Medium')!
      ];

      for (const viewport of testViewports) {
        await ResponsiveTestUtils.setViewport(page, viewport);
        await page.reload();
        await page.waitForLoadState('networkidle');

        console.log(`Testing spacing on ${viewport.name}`);

        for (const selector of spacingElements) {
          const bounds = await ResponsiveTestUtils.getElementBounds(page, selector);
          
          if (bounds) {
            // Check margins are reasonable
            expect(bounds.margin.top).toBeGreaterThanOrEqual(0);
            expect(bounds.margin.bottom).toBeGreaterThanOrEqual(0);
            expect(bounds.margin.left).toBeGreaterThanOrEqual(0);
            expect(bounds.margin.right).toBeGreaterThanOrEqual(0);

            // Check padding is reasonable
            expect(bounds.padding.top).toBeGreaterThanOrEqual(0);
            expect(bounds.padding.bottom).toBeGreaterThanOrEqual(0);
            expect(bounds.padding.left).toBeGreaterThanOrEqual(0);
            expect(bounds.padding.right).toBeGreaterThanOrEqual(0);

            console.log(`${selector} margins: ${bounds.margin.top}/${bounds.margin.right}/${bounds.margin.bottom}/${bounds.margin.left}`);
          }
        }
      }
    });
  });

  test.describe('Accessibility and usability verification', () => {
    test('Touch targets meet minimum size requirements', async ({ page }) => {
      await loginPage.navigate();

      const mobileViewports = getViewportsByCategory('mobile').slice(0, 2);

      for (const viewport of mobileViewports) {
        console.log(`Testing touch targets on ${viewport.name}`);

        // Test login page touch targets
        const loginTouchTargets: TouchTargetTest[] = [
          { selector: '[data-test="username"]', name: 'Username Input' },
          { selector: '[data-test="password"]', name: 'Password Input' },
          { selector: '[data-test="login-button"]', name: 'Login Button' }
        ];

        await LayoutTestHelpers.validateTouchTargets(page, loginTouchTargets, viewport);

        // Test inventory page after login
        await loginPage.login(validUser.username, validUser.password);

        const inventoryTouchTargets: TouchTargetTest[] = [
          { selector: '#react-burger-menu-btn', name: 'Menu Button' },
          { selector: '.shopping_cart_link', name: 'Cart Link' },
          { selector: 'button[id*="add-to-cart"]', name: 'Add to Cart Button' }
        ];

        await LayoutTestHelpers.validateTouchTargets(page, inventoryTouchTargets, viewport);

        // Reset for next viewport
        await page.goto('/');
      }
    });

    test('Content readability across viewports', async ({ page }) => {
      await loginPage.navigate();
      await loginPage.login(validUser.username, validUser.password);

      const contentElements = [
        { selector: '.inventory_item_name', name: 'Product Name' },
        { selector: '.inventory_item_desc', name: 'Product Description' },
        { selector: '.inventory_item_price', name: 'Product Price' }
      ];

      const testViewports = [
        responsiveViewports.find(v => v.name === 'iPhone SE')!,
        responsiveViewports.find(v => v.name === 'iPad')!,
        responsiveViewports.find(v => v.name === 'Desktop Medium')!
      ];

      for (const viewport of testViewports) {
        await ResponsiveTestUtils.setViewport(page, viewport);
        await page.reload();
        await page.waitForLoadState('networkidle');

        console.log(`Testing content readability on ${viewport.name}`);

        for (const element of contentElements) {
          const locator = page.locator(element.selector).first();
          
          if (await locator.isVisible()) {
            // Check font size
            const fontSize = await page.evaluate((selector) => {
              const el = document.querySelector(selector);
              return el ? parseInt(window.getComputedStyle(el).fontSize) : 0;
            }, element.selector);

            // Check line height
            const lineHeight = await page.evaluate((selector) => {
              const el = document.querySelector(selector);
              if (!el) return 0;
              const lh = window.getComputedStyle(el).lineHeight;
              return lh === 'normal' ? fontSize * 1.2 : parseInt(lh);
            }, element.selector);

            // Minimum readable font size
            const minFontSize = viewport.isMobile ? 14 : 12;
            expect(fontSize).toBeGreaterThanOrEqual(minFontSize);

            // Line height should be at least 1.2x font size
            expect(lineHeight).toBeGreaterThanOrEqual(fontSize * 1.2);

            console.log(`${element.name}: ${fontSize}px font, ${lineHeight}px line-height`);
          }
        }
      }
    });
  });

  test.describe('Layout stress testing', () => {
    test('Layout handles extreme viewport sizes', async ({ page }) => {
      const extremeViewports: ViewportConfig[] = [
        {
          name: 'Very Small Mobile',
          width: 320,
          height: 480,
          deviceScaleFactor: 1,
          isMobile: true,
          hasTouch: true,
          category: 'mobile'
        },
        {
          name: 'Ultra Wide Desktop',
          width: 3440,
          height: 1440,
          deviceScaleFactor: 1,
          isMobile: false,
          hasTouch: false,
          category: 'desktop'
        }
      ];

      await loginPage.navigate();

      for (const viewport of extremeViewports) {
        await ResponsiveTestUtils.setViewport(page, viewport);
        await page.reload();

        console.log(`Testing extreme viewport: ${viewport.name} (${viewport.width}x${viewport.height})`);

        // Check critical elements are still visible
        const criticalElements = [
          '[data-test="username"]',
          '[data-test="password"]',
          '[data-test="login-button"]'
        ];

        for (const selector of criticalElements) {
          const element = page.locator(selector);
          await expect(element).toBeVisible();

          const bounds = await ResponsiveTestUtils.getElementBounds(page, selector);
          const viewportInfo = await ResponsiveTestUtils.getViewportInfo(page);

          // Element should not overflow
          expect(bounds!.right).toBeLessThanOrEqual(viewportInfo.width);
          expect(bounds!.bottom).toBeLessThanOrEqual(viewportInfo.height);
        }

        // Test functionality still works
        await page.locator('[data-test="username"]').fill(validUser.username);
        await page.locator('[data-test="password"]').fill(validUser.password);
        await page.locator('[data-test="login-button"]').click();

        await expect(page).toHaveURL(/.*inventory.html/);

        // Reset for next test
        await page.goto('/');
      }
    });

    test('Layout handles dynamic content changes', async ({ page }) => {
      await loginPage.navigate();
      await loginPage.login(validUser.username, validUser.password);

      const mobileViewport = responsiveViewports.find(v => v.name === 'iPhone 12')!;
      await ResponsiveTestUtils.setViewport(page, mobileViewport);

      // Add multiple items to cart and check layout
      const productButtons = page.locator('button[id*="add-to-cart"]');
      const buttonCount = await productButtons.count();

      for (let i = 0; i < Math.min(buttonCount, 3); i++) {
        await productButtons.nth(i).click();
        
        // Check cart badge updates
        const cartBadge = page.locator('.shopping_cart_badge');
        await expect(cartBadge).toBeVisible();
        await expect(cartBadge).toHaveText((i + 1).toString());

        // Check layout is still intact
        const headerBounds = await ResponsiveTestUtils.getElementBounds(page, '.header_container');
        const viewportInfo = await ResponsiveTestUtils.getViewportInfo(page);

        expect(headerBounds!.right).toBeLessThanOrEqual(viewportInfo.width);
      }
    });
  });
});