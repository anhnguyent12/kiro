import { Browser, BrowserContext, chromium, firefox, webkit, LaunchOptions, Page } from '@playwright/test';
import { TestIsolation, ResourceMonitor } from '@config/parallel-config';

/**
 * Manages browser instances and contexts for testing with parallel execution optimization
 * Provides static methods for browser lifecycle management
 */
export class BrowserManager {
  private static browsers: Map<string, Browser> = new Map();
  private static contexts: Map<string, BrowserContext> = new Map();
  private static resourceMonitor: ResourceMonitor = new ResourceMonitor();

  /**
   * Launch a browser instance with optimized settings for parallel execution
   * @param browserType - Type of browser to launch ('chromium', 'firefox', 'webkit')
   * @param options - Optional launch options
   * @returns Promise<Browser> - The launched browser instance
   */
  static async launchBrowser(
    browserType: string, 
    options: LaunchOptions = {}
  ): Promise<Browser> {
    const defaultOptions: LaunchOptions = {
      headless: process.env.CI ? true : (process.env.HEADED !== 'true'),
      slowMo: process.env.CI ? 0 : 50, // Reduced slowMo for parallel execution
      ...options
    };

    let browser: Browser;

    try {
      switch (browserType.toLowerCase()) {
        case 'chromium':
        case 'chrome':
          browser = await chromium.launch({
            ...defaultOptions,
            args: [
              '--disable-web-security',
              '--disable-features=VizDisplayCompositor',
              '--disable-background-timer-throttling',
              '--disable-backgrounding-occluded-windows',
              '--disable-renderer-backgrounding',
              '--no-sandbox',
              '--disable-dev-shm-usage',
              '--disable-gpu', // Disable GPU for CI stability
              '--disable-extensions',
              '--disable-plugins',
              '--disable-setuid-sandbox'
            ]
          });
          break;

        case 'firefox':
          browser = await firefox.launch({
            ...defaultOptions,
            firefoxUserPrefs: {
              'security.tls.insecure_fallback_hosts': 'www.saucedemo.com',
              'media.navigator.streams.fake': true, // Disable media prompts
              'media.navigator.permission.disabled': true
            }
          });
          break;

        case 'webkit':
        case 'safari':
          browser = await webkit.launch(defaultOptions);
          break;

        default:
          throw new Error(`Unsupported browser type: ${browserType}`);
      }

      // Store browser instance for cleanup with unique ID
      const browserId = `${browserType}-${Date.now()}`;
      this.browsers.set(browserId, browser);
      
      console.log(`Browser ${browserType} launched successfully for parallel execution`);
      return browser;

    } catch (error) {
      throw new Error(`Failed to launch ${browserType} browser: ${error}`);
    }
  }

  /**
   * Create an isolated browser context optimized for parallel execution
   * @param browser - Browser instance to create context from
   * @param options - Optional context options
   * @returns Promise<BrowserContext> - The created browser context
   */
  static async createContext(
    browser: Browser,
    options: any = {}
  ): Promise<BrowserContext> {
    try {
      const context = await TestIsolation.createIsolatedContext(browser, options);
      
      // Store context for cleanup with unique ID
      const contextId = `context-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      this.contexts.set(contextId, context);

      console.log('Isolated browser context created successfully for parallel execution');
      return context;

    } catch (error) {
      throw new Error(`Failed to create browser context: ${error}`);
    }
  }

  /**
   * Close a browser instance
   * @param browser - Browser instance to close
   */
  static async closeBrowser(browser: Browser): Promise<void> {
    try {
      if (browser && browser.isConnected()) {
        await browser.close();
        
        // Remove from stored browsers
        for (const [key, storedBrowser] of this.browsers.entries()) {
          if (storedBrowser === browser) {
            this.browsers.delete(key);
            break;
          }
        }
        
        console.log('Browser closed successfully');
      }
    } catch (error) {
      console.error(`Error closing browser: ${error}`);
    }
  }

  /**
   * Close a browser context with proper cleanup for parallel execution
   * @param context - Browser context to close
   */
  static async closeContext(context: BrowserContext): Promise<void> {
    try {
      await TestIsolation.cleanupContext(context);
      
      // Remove from stored contexts
      for (const [key, storedContext] of this.contexts.entries()) {
        if (storedContext === context) {
          this.contexts.delete(key);
          break;
        }
      }
      
      console.log('Browser context closed successfully with cleanup');
    } catch (error) {
      console.error(`Error closing browser context: ${error}`);
    }
  }

  /**
   * Close all open browsers and contexts with parallel execution cleanup
   */
  static async closeAll(): Promise<void> {
    await this.cleanupAll();
  }

  /**
   * Clean up all browser instances and contexts
   */
  static async cleanupAll(): Promise<void> {
    console.log('Cleaning up all browser instances...');
    
    // Close all contexts
    const contextPromises = Array.from(this.contexts.values()).map(context => 
      this.closeContext(context).catch(error => 
        console.warn('Error closing context:', error)
      )
    );
    await Promise.all(contextPromises);
    
    // Close all browsers
    const browserPromises = Array.from(this.browsers.values()).map(browser => 
      this.closeBrowser(browser).catch(error => 
        console.warn('Error closing browser:', error)
      )
    );
    await Promise.all(browserPromises);
    
    // Clear tracking maps
    this.browsers.clear();
    this.contexts.clear();
    
    // Log resource usage
    this.resourceMonitor.logResourceUsage('Browser cleanup');
    
    console.log('Browser cleanup completed');
  }

  /**
   * Get supported browser types
   * @returns Array of supported browser type strings
   */
  static getSupportedBrowsers(): string[] {
    return ['chromium', 'firefox', 'webkit'];
  }

  /**
   * Check if a browser type is supported
   * @param browserType - Browser type to check
   * @returns boolean - True if supported, false otherwise
   */
  static isBrowserSupported(browserType: string): boolean {
    return this.getSupportedBrowsers().includes(browserType.toLowerCase());
  }

  /**
   * Launch browser with retry mechanism
   * @param browserType - Type of browser to launch
   * @param maxRetries - Maximum number of retry attempts
   * @param options - Optional launch options
   * @returns Promise<Browser> - The launched browser instance
   */
  static async launchBrowserWithRetry(
    browserType: string,
    maxRetries: number = 3,
    options: LaunchOptions = {}
  ): Promise<Browser> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`Attempting to launch ${browserType} browser (attempt ${attempt}/${maxRetries})`);
        return await this.launchBrowser(browserType, options);
      } catch (error) {
        lastError = error as Error;
        console.warn(`Failed to launch ${browserType} on attempt ${attempt}: ${error}`);
        
        if (attempt < maxRetries) {
          // Wait before retry with exponential backoff
          const delay = Math.pow(2, attempt) * 1000;
          console.log(`Waiting ${delay}ms before retry...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw new Error(`Failed to launch ${browserType} after ${maxRetries} attempts. Last error: ${lastError?.message}`);
  }

  /**
   * Get browser information
   * @param browser - Browser instance
   * @returns Object containing browser information
   */
  static async getBrowserInfo(browser: Browser): Promise<{
    name: string;
    version: string;
    isConnected: boolean;
    contextCount: number;
  }> {
    try {
      const version = await browser.version();
      const browserName = browser.browserType().name();
      const contexts = browser.contexts();
      
      return {
        name: browserName,
        version: version,
        isConnected: browser.isConnected(),
        contextCount: contexts.length
      };
    } catch (error) {
      throw new Error(`Failed to get browser info: ${error}`);
    }
  }

  /**
   * Create a page with optimized settings for parallel execution
   * @param context - Browser context to create page from
   * @returns Promise<Page> - The created page
   */
  static async createOptimizedPage(context: BrowserContext): Promise<Page> {
    const page = await context.newPage();
    
    // Optimize page for parallel execution
    await page.setViewportSize({ width: 1280, height: 720 });
    
    // Set up performance optimizations
    await page.route('**/*', (route) => {
      const request = route.request();
      const resourceType = request.resourceType();
      
      // Block unnecessary resources to speed up tests
      if (['font', 'media'].includes(resourceType) && 
          !request.url().includes('saucedemo.com')) {
        route.abort();
      } else {
        route.continue();
      }
    });
    
    return page;
  }

  /**
   * Get current resource usage statistics
   */
  static getResourceUsage() {
    return this.resourceMonitor.getResourceUsage();
  }

  /**
   * Monitor browser resource usage
   */
  static logResourceUsage(context: string = 'Browser operations') {
    this.resourceMonitor.logResourceUsage(context);
  }
}