import { Page } from '@playwright/test';
import path from 'path';

/**
 * Abstract base class for all page objects
 * Provides common functionality and enforces consistent interface
 */
export abstract class BasePage {
  protected page: Page;
  protected baseUrl: string;

  constructor(page: Page) {
    this.page = page;
    this.baseUrl = 'https://www.saucedemo.com';
  }

  /**
   * Navigate to the specific page - must be implemented by subclasses
   */
  abstract navigate(): Promise<void>;

  /**
   * Check if the page is loaded - must be implemented by subclasses
   */
  abstract isLoaded(): Promise<boolean>;

  /**
   * Wait for an element to be visible on the page
   * @param selector - CSS selector for the element
   * @param timeout - Optional timeout in milliseconds (default: 10000)
   */
  async waitForElement(selector: string, timeout: number = 10000): Promise<void> {
    try {
      await this.page.waitForSelector(selector, { 
        state: 'visible', 
        timeout 
      });
    } catch (error) {
      throw new Error(`Element with selector "${selector}" not found within ${timeout}ms. ${error}`);
    }
  }

  /**
   * Click on an element
   * @param selector - CSS selector for the element to click
   */
  async clickElement(selector: string): Promise<void> {
    try {
      await this.waitForElement(selector);
      await this.page.click(selector);
    } catch (error) {
      await this.takeScreenshot(`click-error-${Date.now()}`);
      throw new Error(`Failed to click element "${selector}". ${error}`);
    }
  }

  /**
   * Fill an input field with text
   * @param selector - CSS selector for the input element
   * @param value - Text value to fill
   */
  async fillInput(selector: string, value: string): Promise<void> {
    try {
      await this.waitForElement(selector);
      await this.page.fill(selector, value);
    } catch (error) {
      await this.takeScreenshot(`fill-error-${Date.now()}`);
      throw new Error(`Failed to fill input "${selector}" with value "${value}". ${error}`);
    }
  }

  /**
   * Get text content from an element
   * @param selector - CSS selector for the element
   * @returns Promise<string> - The text content of the element
   */
  async getText(selector: string): Promise<string> {
    try {
      await this.waitForElement(selector);
      const text = await this.page.textContent(selector);
      return text?.trim() || '';
    } catch (error) {
      await this.takeScreenshot(`get-text-error-${Date.now()}`);
      throw new Error(`Failed to get text from element "${selector}". ${error}`);
    }
  }

  /**
   * Take a screenshot and save it with the given name
   * @param name - Name for the screenshot file (without extension)
   */
  async takeScreenshot(name: string): Promise<void> {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `${name}-${timestamp}.png`;
      const screenshotPath = path.join('test-results', 'screenshots', filename);
      
      await this.page.screenshot({ 
        path: screenshotPath,
        fullPage: true 
      });
      
      console.log(`Screenshot saved: ${screenshotPath}`);
    } catch (error) {
      console.error(`Failed to take screenshot "${name}": ${error}`);
    }
  }

  /**
   * Wait for page to be fully loaded
   */
  async waitForPageLoad(): Promise<void> {
    try {
      await this.page.waitForLoadState('networkidle');
    } catch (error) {
      throw new Error(`Page failed to load completely. ${error}`);
    }
  }

  /**
   * Get the current page URL
   */
  getCurrentUrl(): string {
    return this.page.url();
  }

  /**
   * Get the page title
   */
  async getPageTitle(): Promise<string> {
    return await this.page.title();
  }

  /**
   * Check if an element is visible
   * @param selector - CSS selector for the element
   */
  async isElementVisible(selector: string): Promise<boolean> {
    try {
      return await this.page.isVisible(selector);
    } catch (error) {
      return false;
    }
  }

  /**
   * Check if an element is enabled
   * @param selector - CSS selector for the element
   */
  async isElementEnabled(selector: string): Promise<boolean> {
    try {
      return await this.page.isEnabled(selector);
    } catch (error) {
      return false;
    }
  }

  /**
   * Handle errors with screenshot capture
   * @param error - The error that occurred
   * @param context - Additional context about where the error occurred
   */
  protected async handleError(error: Error, context: string): Promise<void> {
    const errorScreenshot = `error-${context}-${Date.now()}`;
    await this.takeScreenshot(errorScreenshot);
    
    console.error(`Error in ${context}: ${error.message}`);
    console.error(`Screenshot captured: ${errorScreenshot}`);
    
    throw error;
  }
}