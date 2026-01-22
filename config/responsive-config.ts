/**
 * Responsive design configuration for testing across different viewport sizes
 * Provides viewport configurations and utilities for responsive testing
 */

export interface ViewportConfig {
  name: string;
  width: number;
  height: number;
  deviceScaleFactor?: number;
  isMobile?: boolean;
  hasTouch?: boolean;
  userAgent?: string;
  category: 'desktop' | 'tablet' | 'mobile';
  orientation?: 'portrait' | 'landscape';
}

export interface ResponsiveBreakpoint {
  name: string;
  minWidth: number;
  maxWidth?: number;
  description: string;
}

/**
 * Standard responsive breakpoints
 */
export const responsiveBreakpoints: ResponsiveBreakpoint[] = [
  {
    name: 'mobile-small',
    minWidth: 0,
    maxWidth: 479,
    description: 'Small mobile devices'
  },
  {
    name: 'mobile',
    minWidth: 480,
    maxWidth: 767,
    description: 'Mobile devices'
  },
  {
    name: 'tablet',
    minWidth: 768,
    maxWidth: 1023,
    description: 'Tablet devices'
  },
  {
    name: 'desktop',
    minWidth: 1024,
    maxWidth: 1439,
    description: 'Desktop screens'
  },
  {
    name: 'desktop-large',
    minWidth: 1440,
    description: 'Large desktop screens'
  }
];

/**
 * Comprehensive viewport configurations for responsive testing
 */
export const responsiveViewports: ViewportConfig[] = [
  // Mobile devices - Portrait
  {
    name: 'iPhone SE',
    width: 375,
    height: 667,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    category: 'mobile',
    orientation: 'portrait',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
  },
  {
    name: 'iPhone 12',
    width: 390,
    height: 844,
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    category: 'mobile',
    orientation: 'portrait',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
  },
  {
    name: 'iPhone 12 Pro Max',
    width: 428,
    height: 926,
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    category: 'mobile',
    orientation: 'portrait',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
  },
  {
    name: 'Samsung Galaxy S21',
    width: 360,
    height: 800,
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    category: 'mobile',
    orientation: 'portrait',
    userAgent: 'Mozilla/5.0 (Linux; Android 11; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36'
  },

  // Mobile devices - Landscape
  {
    name: 'iPhone 12 Landscape',
    width: 844,
    height: 390,
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    category: 'mobile',
    orientation: 'landscape',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
  },
  {
    name: 'Samsung Galaxy S21 Landscape',
    width: 800,
    height: 360,
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    category: 'mobile',
    orientation: 'landscape',
    userAgent: 'Mozilla/5.0 (Linux; Android 11; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36'
  },

  // Tablet devices - Portrait
  {
    name: 'iPad',
    width: 768,
    height: 1024,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    category: 'tablet',
    orientation: 'portrait',
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
  },
  {
    name: 'iPad Pro 11',
    width: 834,
    height: 1194,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    category: 'tablet',
    orientation: 'portrait',
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
  },
  {
    name: 'iPad Pro 12.9',
    width: 1024,
    height: 1366,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    category: 'tablet',
    orientation: 'portrait',
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
  },

  // Tablet devices - Landscape
  {
    name: 'iPad Landscape',
    width: 1024,
    height: 768,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    category: 'tablet',
    orientation: 'landscape',
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
  },
  {
    name: 'iPad Pro 11 Landscape',
    width: 1194,
    height: 834,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    category: 'tablet',
    orientation: 'landscape',
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
  },

  // Desktop viewports
  {
    name: 'Desktop Small',
    width: 1024,
    height: 768,
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false,
    category: 'desktop',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
  },
  {
    name: 'Desktop Medium',
    width: 1366,
    height: 768,
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false,
    category: 'desktop',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
  },
  {
    name: 'Desktop Large',
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false,
    category: 'desktop',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
  },
  {
    name: 'Desktop Extra Large',
    width: 2560,
    height: 1440,
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false,
    category: 'desktop',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
  }
];

/**
 * Get viewports by category
 */
export function getViewportsByCategory(category: 'desktop' | 'tablet' | 'mobile'): ViewportConfig[] {
  return responsiveViewports.filter(viewport => viewport.category === category);
}

/**
 * Get viewports by orientation
 */
export function getViewportsByOrientation(orientation: 'portrait' | 'landscape'): ViewportConfig[] {
  return responsiveViewports.filter(viewport => viewport.orientation === orientation);
}

/**
 * Get breakpoint for viewport width
 */
export function getBreakpointForWidth(width: number): ResponsiveBreakpoint | undefined {
  return responsiveBreakpoints.find(breakpoint => 
    width >= breakpoint.minWidth && 
    (breakpoint.maxWidth === undefined || width <= breakpoint.maxWidth)
  );
}

/**
 * Check if viewport is mobile
 */
export function isMobileViewport(viewport: ViewportConfig): boolean {
  return viewport.isMobile === true || viewport.category === 'mobile';
}

/**
 * Check if viewport is tablet
 */
export function isTabletViewport(viewport: ViewportConfig): boolean {
  return viewport.category === 'tablet';
}

/**
 * Check if viewport is desktop
 */
export function isDesktopViewport(viewport: ViewportConfig): boolean {
  return viewport.category === 'desktop';
}

/**
 * Responsive test utilities
 */
export class ResponsiveTestUtils {
  /**
   * Set viewport for page
   */
  static async setViewport(page: any, viewport: ViewportConfig) {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height
    });

    if (viewport.userAgent) {
      await page.setExtraHTTPHeaders({
        'User-Agent': viewport.userAgent
      });
    }
  }

  /**
   * Get current viewport info
   */
  static async getViewportInfo(page: any) {
    return await page.evaluate(() => ({
      width: window.innerWidth,
      height: window.innerHeight,
      devicePixelRatio: window.devicePixelRatio,
      userAgent: navigator.userAgent,
      touchSupport: 'ontouchstart' in window || navigator.maxTouchPoints > 0
    }));
  }

  /**
   * Check if element is visible in viewport
   */
  static async isElementInViewport(page: any, selector: string): Promise<boolean> {
    return await page.evaluate((sel: string) => {
      const element = document.querySelector(sel);
      if (!element) return false;

      const rect = element.getBoundingClientRect();
      return (
        rect.top >= 0 &&
        rect.left >= 0 &&
        rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
        rect.right <= (window.innerWidth || document.documentElement.clientWidth)
      );
    }, selector);
  }

  /**
   * Get element dimensions and position
   */
  static async getElementBounds(page: any, selector: string) {
    return await page.evaluate((sel: string) => {
      const element = document.querySelector(sel);
      if (!element) return null;

      const rect = element.getBoundingClientRect();
      const computedStyle = window.getComputedStyle(element);
      
      return {
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        left: rect.left,
        margin: {
          top: parseInt(computedStyle.marginTop) || 0,
          right: parseInt(computedStyle.marginRight) || 0,
          bottom: parseInt(computedStyle.marginBottom) || 0,
          left: parseInt(computedStyle.marginLeft) || 0
        },
        padding: {
          top: parseInt(computedStyle.paddingTop) || 0,
          right: parseInt(computedStyle.paddingRight) || 0,
          bottom: parseInt(computedStyle.paddingBottom) || 0,
          left: parseInt(computedStyle.paddingLeft) || 0
        }
      };
    }, selector);
  }

  /**
   * Check if layout is responsive
   */
  static async checkResponsiveLayout(page: any, selectors: string[]): Promise<{
    selector: string;
    isResponsive: boolean;
    issues: string[];
  }[]> {
    const results = [];

    for (const selector of selectors) {
      const element = page.locator(selector);
      const isVisible = await element.isVisible().catch(() => false);
      
      if (!isVisible) {
        results.push({
          selector,
          isResponsive: false,
          issues: ['Element not visible']
        });
        continue;
      }

      const bounds = await this.getElementBounds(page, selector);
      const viewportInfo = await this.getViewportInfo(page);
      const issues: string[] = [];

      if (!bounds) {
        results.push({
          selector,
          isResponsive: false,
          issues: ['Element not found']
        });
        continue;
      }

      // Check if element overflows viewport
      if (bounds.right > viewportInfo.width) {
        issues.push('Element overflows viewport horizontally');
      }

      if (bounds.bottom > viewportInfo.height) {
        issues.push('Element overflows viewport vertically');
      }

      // Check if element is too small on mobile
      if (viewportInfo.width < 768) {
        if (bounds.width < 44 || bounds.height < 44) {
          issues.push('Element may be too small for touch interaction');
        }
      }

      // Check if text is readable
      const fontSize = await page.evaluate((sel: string) => {
        const element = document.querySelector(sel);
        if (!element) return null;
        return parseInt(window.getComputedStyle(element).fontSize);
      }, selector);

      if (fontSize && fontSize < 14 && viewportInfo.width < 768) {
        issues.push('Text may be too small on mobile devices');
      }

      results.push({
        selector,
        isResponsive: issues.length === 0,
        issues
      });
    }

    return results;
  }

  /**
   * Test element visibility across viewports
   */
  static async testElementVisibilityAcrossViewports(
    page: any, 
    selector: string, 
    viewports: ViewportConfig[]
  ): Promise<{
    viewport: string;
    isVisible: boolean;
    bounds: any;
  }[]> {
    const results = [];

    for (const viewport of viewports) {
      await this.setViewport(page, viewport);
      await page.waitForLoadState('networkidle');

      const isVisible = await page.locator(selector).isVisible().catch(() => false);
      const bounds = isVisible ? await this.getElementBounds(page, selector) : null;

      results.push({
        viewport: viewport.name,
        isVisible,
        bounds
      });
    }

    return results;
  }

  /**
   * Capture screenshots across viewports
   */
  static async captureResponsiveScreenshots(
    page: any, 
    viewports: ViewportConfig[], 
    screenshotName: string
  ): Promise<string[]> {
    const screenshots = [];

    for (const viewport of viewports) {
      await this.setViewport(page, viewport);
      await page.waitForLoadState('networkidle');

      const filename = `${screenshotName}-${viewport.name.toLowerCase().replace(/\s+/g, '-')}.png`;
      await page.screenshot({ 
        path: `test-results/screenshots/${filename}`,
        fullPage: true 
      });
      
      screenshots.push(filename);
    }

    return screenshots;
  }
}