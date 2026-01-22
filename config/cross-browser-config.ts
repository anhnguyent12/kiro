/**
 * Cross-browser configuration for Saucedemo automation testing
 * Provides browser-specific configurations and utilities for multi-browser testing
 */

import { devices } from '@playwright/test';

export interface BrowserConfig {
  name: string;
  browserName: 'chromium' | 'firefox' | 'webkit';
  device?: any;
  launchOptions?: any;
  contextOptions?: any;
  viewport?: { width: number; height: number };
  userAgent?: string;
  locale?: string;
  timezoneId?: string;
  permissions?: string[];
  geolocation?: { latitude: number; longitude: number };
  colorScheme?: 'light' | 'dark' | 'no-preference';
  reducedMotion?: 'reduce' | 'no-preference';
  forcedColors?: 'active' | 'none';
  extraHTTPHeaders?: Record<string, string>;
}

export interface ResponsiveConfig {
  name: string;
  viewport: { width: number; height: number };
  deviceScaleFactor?: number;
  isMobile?: boolean;
  hasTouch?: boolean;
  userAgent?: string;
}

/**
 * Desktop browser configurations
 */
export const desktopBrowsers: BrowserConfig[] = [
  {
    name: 'Desktop Chrome',
    browserName: 'chromium',
    device: devices['Desktop Chrome'],
    launchOptions: {
      channel: 'chrome',
      args: [
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-extensions',
        '--disable-plugins',
        '--disable-images', // Speed up tests by not loading images
        '--disable-javascript-harmony-shipping',
        '--disable-background-networking',
        '--disable-sync',
        '--disable-translate',
        '--disable-ipc-flooding-protection'
      ]
    },
    contextOptions: {
      ignoreHTTPSErrors: true,
      bypassCSP: false,
      reducedMotion: 'reduce',
      colorScheme: 'light'
    },
    viewport: { width: 1920, height: 1080 },
    locale: 'en-US',
    timezoneId: 'America/New_York'
  },
  {
    name: 'Desktop Firefox',
    browserName: 'firefox',
    device: devices['Desktop Firefox'],
    launchOptions: {
      firefoxUserPrefs: {
        'security.tls.insecure_fallback_hosts': 'www.saucedemo.com',
        'media.navigator.streams.fake': true,
        'media.navigator.permission.disabled': true,
        'dom.webnotifications.enabled': false,
        'dom.push.enabled': false,
        'geo.enabled': false,
        'permissions.default.microphone': 2,
        'permissions.default.camera': 2,
        'permissions.default.desktop-notification': 2,
        'permissions.default.geo': 2,
        'browser.safebrowsing.enabled': false,
        'browser.safebrowsing.malware.enabled': false,
        'network.http.speculative-parallel-limit': 0,
        'network.dns.disablePrefetch': true,
        'network.prefetch-next': false
      }
    },
    contextOptions: {
      ignoreHTTPSErrors: true,
      bypassCSP: false,
      reducedMotion: 'reduce',
      colorScheme: 'light'
    },
    viewport: { width: 1920, height: 1080 },
    locale: 'en-US',
    timezoneId: 'America/New_York'
  },
  {
    name: 'Desktop Safari',
    browserName: 'webkit',
    device: devices['Desktop Safari'],
    launchOptions: {
      // WebKit specific launch options
    },
    contextOptions: {
      ignoreHTTPSErrors: true,
      bypassCSP: false,
      reducedMotion: 'reduce',
      colorScheme: 'light'
    },
    viewport: { width: 1920, height: 1080 },
    locale: 'en-US',
    timezoneId: 'America/New_York'
  }
];

/**
 * Mobile browser configurations
 */
export const mobileBrowsers: BrowserConfig[] = [
  {
    name: 'Mobile Chrome',
    browserName: 'chromium',
    device: devices['Pixel 5'],
    launchOptions: {
      args: [
        '--disable-web-security',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-extensions'
      ]
    },
    contextOptions: {
      ignoreHTTPSErrors: true,
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
      colorScheme: 'light'
    },
    locale: 'en-US',
    timezoneId: 'America/New_York'
  },
  {
    name: 'Mobile Safari',
    browserName: 'webkit',
    device: devices['iPhone 12'],
    contextOptions: {
      ignoreHTTPSErrors: true,
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
      colorScheme: 'light'
    },
    locale: 'en-US',
    timezoneId: 'America/New_York'
  },
  {
    name: 'Mobile Firefox',
    browserName: 'firefox',
    device: devices['Galaxy S9+'],
    launchOptions: {
      firefoxUserPrefs: {
        'security.tls.insecure_fallback_hosts': 'www.saucedemo.com',
        'media.navigator.streams.fake': true,
        'media.navigator.permission.disabled': true
      }
    },
    contextOptions: {
      ignoreHTTPSErrors: true,
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
      colorScheme: 'light'
    },
    locale: 'en-US',
    timezoneId: 'America/New_York'
  }
];

/**
 * Responsive viewport configurations
 */
export const responsiveViewports: ResponsiveConfig[] = [
  // Desktop viewports
  {
    name: 'Desktop Large',
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false
  },
  {
    name: 'Desktop Medium',
    viewport: { width: 1366, height: 768 },
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false
  },
  {
    name: 'Desktop Small',
    viewport: { width: 1024, height: 768 },
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false
  },
  
  // Tablet viewports
  {
    name: 'Tablet Landscape',
    viewport: { width: 1024, height: 768 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 15_0 like Mac OS X) AppleWebKit/605.1.15'
  },
  {
    name: 'Tablet Portrait',
    viewport: { width: 768, height: 1024 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 15_0 like Mac OS X) AppleWebKit/605.1.15'
  },
  
  // Mobile viewports
  {
    name: 'Mobile Large',
    viewport: { width: 414, height: 896 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15'
  },
  {
    name: 'Mobile Medium',
    viewport: { width: 375, height: 667 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15'
  },
  {
    name: 'Mobile Small',
    viewport: { width: 320, height: 568 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15'
  }
];

/**
 * Browser matrix for comprehensive testing
 */
export const browserMatrix = {
  desktop: desktopBrowsers,
  mobile: mobileBrowsers,
  all: [...desktopBrowsers, ...mobileBrowsers]
};

/**
 * Get browser configuration by name
 */
export function getBrowserConfig(browserName: string): BrowserConfig | undefined {
  return browserMatrix.all.find(config => config.name === browserName);
}

/**
 * Get browsers for specific test type
 */
export function getBrowsersForTestType(testType: 'smoke' | 'regression' | 'cross-browser' | 'responsive'): BrowserConfig[] {
  switch (testType) {
    case 'smoke':
      // Only Chrome for smoke tests
      return [desktopBrowsers[0]];
    
    case 'regression':
      // Desktop browsers for regression
      return desktopBrowsers;
    
    case 'cross-browser':
      // All desktop browsers
      return desktopBrowsers;
    
    case 'responsive':
      // All browsers including mobile
      return browserMatrix.all;
    
    default:
      return desktopBrowsers;
  }
}

/**
 * Get responsive configurations for testing
 */
export function getResponsiveConfigs(category?: 'desktop' | 'tablet' | 'mobile'): ResponsiveConfig[] {
  if (!category) {
    return responsiveViewports;
  }
  
  switch (category) {
    case 'desktop':
      return responsiveViewports.filter(config => !config.isMobile);
    case 'tablet':
      return responsiveViewports.filter(config => 
        config.isMobile && (config.viewport.width >= 768 || config.viewport.height >= 768)
      );
    case 'mobile':
      return responsiveViewports.filter(config => 
        config.isMobile && config.viewport.width < 768 && config.viewport.height < 768
      );
    default:
      return responsiveViewports;
  }
}

/**
 * Browser capability detection
 */
export interface BrowserCapabilities {
  supportsWebGL: boolean;
  supportsServiceWorkers: boolean;
  supportsWebAssembly: boolean;
  supportsES6: boolean;
  supportsCSS3: boolean;
  supportsTouch: boolean;
  supportsGeolocation: boolean;
  supportsLocalStorage: boolean;
  supportsSessionStorage: boolean;
  supportsIndexedDB: boolean;
}

export function getBrowserCapabilities(browserName: 'chromium' | 'firefox' | 'webkit'): BrowserCapabilities {
  const baseCapabilities: BrowserCapabilities = {
    supportsWebGL: true,
    supportsServiceWorkers: true,
    supportsWebAssembly: true,
    supportsES6: true,
    supportsCSS3: true,
    supportsTouch: false,
    supportsGeolocation: true,
    supportsLocalStorage: true,
    supportsSessionStorage: true,
    supportsIndexedDB: true
  };
  
  switch (browserName) {
    case 'chromium':
      return {
        ...baseCapabilities,
        supportsTouch: true // Chrome supports touch events
      };
    
    case 'firefox':
      return {
        ...baseCapabilities,
        supportsTouch: true // Firefox supports touch events
      };
    
    case 'webkit':
      return {
        ...baseCapabilities,
        supportsTouch: true, // Safari supports touch events
        supportsWebGL: true // Safari supports WebGL
      };
    
    default:
      return baseCapabilities;
  }
}

/**
 * Environment-specific browser configurations
 */
export function getEnvironmentBrowserConfig(environment: 'local' | 'ci' | 'staging' | 'production'): Partial<BrowserConfig> {
  const isCI = environment === 'ci';
  const isProduction = environment === 'production';
  
  return {
    launchOptions: {
      headless: isCI || isProduction,
      slowMo: environment === 'local' ? 100 : 0, // Slow down for local debugging
      devtools: environment === 'local',
      args: isCI ? [
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-extensions',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding'
      ] : []
    },
    contextOptions: {
      recordVideo: isCI ? { dir: 'test-results/videos' } : undefined,
      recordHar: isCI ? { path: 'test-results/har' } : undefined
    }
  };
}

/**
 * Cross-browser test utilities
 */
export class CrossBrowserTestUtils {
  /**
   * Check if a feature is supported in the current browser
   */
  static async isFeatureSupported(page: any, feature: keyof BrowserCapabilities): Promise<boolean> {
    const browserName = page.context().browser()?.browserType()?.name();
    const capabilities = getBrowserCapabilities(browserName);
    return capabilities[feature];
  }
  
  /**
   * Skip test if feature is not supported
   */
  static async skipIfNotSupported(page: any, feature: keyof BrowserCapabilities, testName: string) {
    const isSupported = await this.isFeatureSupported(page, feature);
    if (!isSupported) {
      console.log(`Skipping test "${testName}" - feature "${feature}" not supported in current browser`);
      return true;
    }
    return false;
  }
  
  /**
   * Get browser-specific selector
   */
  static getBrowserSpecificSelector(browserName: string, selectors: Record<string, string>): string {
    return selectors[browserName] || selectors.default || Object.values(selectors)[0];
  }
  
  /**
   * Wait for browser-specific conditions
   */
  static async waitForBrowserSpecificCondition(page: any, conditions: Record<string, () => Promise<void>>) {
    const browserName = page.context().browser()?.browserType()?.name();
    const condition = conditions[browserName] || conditions.default;
    
    if (condition) {
      await condition();
    }
  }
}