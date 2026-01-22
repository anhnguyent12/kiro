import { defineConfig } from '@playwright/test';
import { getOptimalWorkerConfig } from '@config/parallel-config';
import { desktopBrowsers, mobileBrowsers, getEnvironmentBrowserConfig } from '@config/cross-browser-config';

/**
 * Playwright configuration for Saucedemo automation testing
 * Supports multiple browsers, optimized parallel execution, and comprehensive reporting
 */
const { workers, timeout } = getOptimalWorkerConfig();
export default defineConfig({
  // Test directory
  testDir: './tests',
  
  // Run tests in files in parallel
  fullyParallel: true,
  
  // Fail the build on CI if you accidentally left test.only in the source code
  forbidOnly: !!process.env.CI,
  
  // Retry on CI only
  retries: process.env.CI ? 2 : 0,
  
  // Optimized worker configuration for parallel execution
  workers: workers,
  
  // Global test timeout - optimized for parallel execution
  timeout: timeout,
  
  // Expect timeout for assertions - optimized for parallel execution
  expect: {
    timeout: process.env.CI ? 15000 : 10000 // Longer timeout in CI
  },
  
  // Reporter configuration - HTML and JSON as required
  reporter: [
    ['html', { 
      outputFolder: 'reports/html-report',
      open: 'never'
    }],
    ['json', { 
      outputFile: 'reports/test-results.json' 
    }],
    ['junit', { 
      outputFile: 'reports/junit-results.xml' 
    }],
    ['list']
  ],
  
  // Shared settings for all projects - optimized for parallel execution
  use: {
    // Base URL for the application
    baseURL: 'https://www.saucedemo.com',
    
    // Collect trace when retrying the failed test
    trace: 'on-first-retry',
    
    // Capture screenshot on failure
    screenshot: 'only-on-failure',
    
    // Record video on failure - optimized for parallel execution
    video: process.env.CI ? 'retain-on-failure' : 'off', // Disable video locally to save resources
    
    // Global timeout for actions - optimized for parallel execution
    actionTimeout: process.env.CI ? 15000 : 10000,
    
    // Global timeout for navigation - optimized for parallel execution
    navigationTimeout: process.env.CI ? 45000 : 30000,
    
    // Test isolation settings for parallel execution
    ignoreHTTPSErrors: true, // Ignore HTTPS errors to prevent flaky tests
    
    // Viewport settings for consistent test execution
    viewport: { width: 1280, height: 720 },
    
    // Locale settings for consistent behavior
    locale: 'en-US',
    timezoneId: 'America/New_York'
  },

  // Configure projects for major browsers with cross-browser support
  projects: [
    // Desktop browsers with optimized configurations
    ...desktopBrowsers.map(browserConfig => ({
      name: browserConfig.name.toLowerCase().replace(/\s+/g, '-'),
      use: {
        ...browserConfig.device,
        ...browserConfig.contextOptions,
        ...getEnvironmentBrowserConfig(process.env.CI ? 'ci' : 'local'),
        browserName: browserConfig.browserName,
        viewport: browserConfig.viewport,
        locale: browserConfig.locale,
        timezoneId: browserConfig.timezoneId,
        launchOptions: {
          ...browserConfig.launchOptions,
          ...getEnvironmentBrowserConfig(process.env.CI ? 'ci' : 'local').launchOptions
        }
      }
    })),

    // Mobile browsers for responsive testing
    ...mobileBrowsers.map(browserConfig => ({
      name: browserConfig.name.toLowerCase().replace(/\s+/g, '-'),
      use: {
        ...browserConfig.device,
        ...browserConfig.contextOptions,
        ...getEnvironmentBrowserConfig(process.env.CI ? 'ci' : 'local'),
        browserName: browserConfig.browserName,
        locale: browserConfig.locale,
        timezoneId: browserConfig.timezoneId,
        launchOptions: {
          ...browserConfig.launchOptions,
          ...getEnvironmentBrowserConfig(process.env.CI ? 'ci' : 'local').launchOptions
        }
      }
    }))
  ],

  // Global setup and teardown
  globalSetup: require.resolve('./config/global-setup.ts'),
  globalTeardown: require.resolve('./config/global-teardown.ts'),

  // Output directory for test artifacts
  outputDir: 'test-results/',
  
  // Whether to preserve output directory on test run
  preserveOutput: 'failures-only'
});