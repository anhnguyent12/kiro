import { test, expect } from '@playwright/test';
import { BrowserManager } from '@utils/BrowserManager';

test.describe('BrowserManager Tests', () => {
  test('should launch and close browser', async () => {
    // Test BrowserManager functionality
    const browser = await BrowserManager.launchBrowser('chromium');
    expect(browser).toBeDefined();
    expect(browser.isConnected()).toBeTruthy();

    // Test browser info
    const browserInfo = await BrowserManager.getBrowserInfo(browser);
    expect(browserInfo.name).toBe('chromium');
    expect(browserInfo.isConnected).toBeTruthy();
    expect(browserInfo.version).toBeDefined();

    // Test context creation
    const context = await BrowserManager.createContext(browser);
    expect(context).toBeDefined();

    // Cleanup
    await BrowserManager.closeContext(context);
    await BrowserManager.closeBrowser(browser);
  });

  test('should handle browser launch with retry', async () => {
    // Test retry mechanism
    const browser = await BrowserManager.launchBrowserWithRetry('chromium', 2);
    expect(browser).toBeDefined();
    expect(browser.isConnected()).toBeTruthy();

    await BrowserManager.closeBrowser(browser);
  });

  test('should validate supported browsers', () => {
    const supportedBrowsers = BrowserManager.getSupportedBrowsers();
    expect(supportedBrowsers).toContain('chromium');
    expect(supportedBrowsers).toContain('firefox');
    expect(supportedBrowsers).toContain('webkit');

    expect(BrowserManager.isBrowserSupported('chromium')).toBeTruthy();
    expect(BrowserManager.isBrowserSupported('unsupported')).toBeFalsy();
  });
});