import { chromium, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { getOptimalWorkerConfig, ResourceMonitor } from './parallel-config';

/**
 * Global setup for Playwright tests with parallel execution optimization
 * Runs once before all tests to prepare the environment
 */
async function globalSetup() {
  const resourceMonitor = new ResourceMonitor();
  console.log('🚀 Starting global setup for Saucedemo automation tests...');
  
  // Log system configuration for parallel execution
  const workerConfig = getOptimalWorkerConfig();
  console.log(`⚙️ Optimal worker configuration: ${workerConfig.workers} workers, ${workerConfig.timeout}ms timeout`);
  
  // Ensure reports directory exists
  const reportsDir = path.join(process.cwd(), 'reports');
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
    console.log('📁 Created reports directory');
  }
  
  // Ensure test-results directory exists
  const testResultsDir = path.join(process.cwd(), 'test-results');
  if (!fs.existsSync(testResultsDir)) {
    fs.mkdirSync(testResultsDir, { recursive: true });
    console.log('📁 Created test-results directory');
  }
  
  // Create parallel execution artifacts directory
  const artifactsDir = path.join(reportsDir, 'parallel-execution');
  if (!fs.existsSync(artifactsDir)) {
    fs.mkdirSync(artifactsDir, { recursive: true });
    console.log('📁 Created parallel execution artifacts directory');
  }
  
  // Verify that the target website is accessible
  const browser = await chromium.launch({
    headless: true,
    args: [
      '--disable-web-security',
      '--disable-features=VizDisplayCompositor',
      '--no-sandbox',
      '--disable-dev-shm-usage'
    ]
  });
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 1280, height: 720 }
  });
  const page = await context.newPage();
  
  try {
    console.log('🌐 Verifying Saucedemo website accessibility...');
    await page.goto('https://www.saucedemo.com', { waitUntil: 'networkidle', timeout: 30000 });
    
    // Check if login form is present
    const loginForm = await page.locator('[data-test="login-container"]');
    await loginForm.waitFor({ timeout: 10000 });
    
    console.log('✅ Saucedemo website is accessible and login form is present');
    
    // Test basic functionality for parallel execution readiness
    const usernameInput = page.locator('[data-test="username"]');
    const passwordInput = page.locator('[data-test="password"]');
    const loginButton = page.locator('[data-test="login-button"]');
    
    await expect(usernameInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    await expect(loginButton).toBeVisible();
    
    console.log('✅ Login form elements are accessible for parallel testing');
    
  } catch (error) {
    console.error('❌ Failed to access Saucedemo website:', error);
    throw new Error('Global setup failed: Cannot access target website');
  } finally {
    await context.close();
    await browser.close();
  }
  
  // Log resource usage after setup
  resourceMonitor.logResourceUsage('Global setup completed');
  
  console.log('✅ Global setup completed successfully with parallel execution optimization');
}

export default globalSetup;