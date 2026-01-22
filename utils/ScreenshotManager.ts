/**
 * Screenshot Manager for automatic screenshot capture on test failures
 * Implements requirement 8.4 - automatic screenshot capture on failures
 */

import { Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

export interface ScreenshotConfig {
  outputDir: string;
  quality: number;
  fullPage: boolean;
  includeTimestamp: boolean;
  includeTestName: boolean;
}

export interface ScreenshotMetadata {
  testName: string;
  browser: string;
  user: string;
  timestamp: string;
  filePath: string;
  fileSize: number;
  dimensions: {
    width: number;
    height: number;
  };
}

export class ScreenshotManager {
  private config: ScreenshotConfig;

  constructor(config: Partial<ScreenshotConfig> = {}) {
    this.config = {
      outputDir: 'reports/screenshots',
      quality: 90,
      fullPage: true,
      includeTimestamp: true,
      includeTestName: true,
      ...config
    };

    this.ensureOutputDirectory();
  }

  /**
   * Capture screenshot on test failure
   */
  async captureFailureScreenshot(
    page: Page,
    testName: string,
    browser: string,
    user: string
  ): Promise<ScreenshotMetadata> {
    console.log(`📸 Capturing failure screenshot for: ${testName}`);

    const filename = this.generateScreenshotFilename(testName, browser, user, 'failure');
    const filePath = path.join(this.config.outputDir, filename);

    try {
      // Capture screenshot with configuration
      const screenshotBuffer = await page.screenshot({
        path: filePath,
        quality: this.config.quality,
        fullPage: this.config.fullPage,
        type: 'png'
      });

      // Get page dimensions safely
      const dimensions = await this.getPageDimensions(page);

      const metadata: ScreenshotMetadata = {
        testName,
        browser,
        user,
        timestamp: new Date().toISOString(),
        filePath,
        fileSize: screenshotBuffer.length,
        dimensions
      };

      console.log(`✅ Screenshot captured: ${filename} (${this.formatFileSize(screenshotBuffer.length)})`);
      return metadata;

    } catch (error) {
      console.error(`❌ Failed to capture screenshot for ${testName}:`, error);
      throw error;
    }
  }

  /**
   * Capture screenshot for successful test (optional)
   */
  async captureSuccessScreenshot(
    page: Page,
    testName: string,
    browser: string,
    user: string
  ): Promise<ScreenshotMetadata> {
    console.log(`📸 Capturing success screenshot for: ${testName}`);

    const filename = this.generateScreenshotFilename(testName, browser, user, 'success');
    const filePath = path.join(this.config.outputDir, filename);

    try {
      const screenshotBuffer = await page.screenshot({
        path: filePath,
        quality: this.config.quality,
        fullPage: this.config.fullPage,
        type: 'png'
      });

      const dimensions = await this.getPageDimensions(page);

      const metadata: ScreenshotMetadata = {
        testName,
        browser,
        user,
        timestamp: new Date().toISOString(),
        filePath,
        fileSize: screenshotBuffer.length,
        dimensions
      };

      console.log(`✅ Success screenshot captured: ${filename}`);
      return metadata;

    } catch (error) {
      console.error(`❌ Failed to capture success screenshot for ${testName}:`, error);
      throw error;
    }
  }

  /**
   * Capture screenshot at specific step
   */
  async captureStepScreenshot(
    page: Page,
    testName: string,
    browser: string,
    user: string,
    stepName: string
  ): Promise<ScreenshotMetadata> {
    console.log(`📸 Capturing step screenshot: ${stepName} for ${testName}`);

    const filename = this.generateScreenshotFilename(testName, browser, user, stepName);
    const filePath = path.join(this.config.outputDir, filename);

    try {
      const screenshotBuffer = await page.screenshot({
        path: filePath,
        quality: this.config.quality,
        fullPage: this.config.fullPage,
        type: 'png'
      });

      const dimensions = await this.getPageDimensions(page);

      const metadata: ScreenshotMetadata = {
        testName,
        browser,
        user,
        timestamp: new Date().toISOString(),
        filePath,
        fileSize: screenshotBuffer.length,
        dimensions
      };

      console.log(`✅ Step screenshot captured: ${filename}`);
      return metadata;

    } catch (error) {
      console.error(`❌ Failed to capture step screenshot for ${testName}:`, error);
      throw error;
    }
  }

  /**
   * Get page dimensions safely
   */
  private async getPageDimensions(page: Page): Promise<{ width: number; height: number }> {
    try {
      return await page.evaluate(() => {
        const w = (globalThis as any).window;
        const d = (globalThis as any).document;
        return {
          width: (w && w.innerWidth) || (d && d.documentElement && d.documentElement.clientWidth) || 1920,
          height: (w && w.innerHeight) || (d && d.documentElement && d.documentElement.clientHeight) || 1080
        };
      });
    } catch (error) {
      console.warn('Could not get page dimensions, using defaults:', error);
      return { width: 1920, height: 1080 };
    }
  }

  /**
   * Generate screenshot filename
   */
  private generateScreenshotFilename(
    testName: string,
    browser: string,
    user: string,
    type: string
  ): string {
    // Sanitize test name for filename
    const sanitizedTestName = this.sanitizeFilename(testName);
    const sanitizedUser = this.sanitizeFilename(user);
    
    let filename = '';

    if (this.config.includeTestName) {
      filename += `${sanitizedTestName}_`;
    }

    filename += `${browser}_${sanitizedUser}_${type}`;

    if (this.config.includeTimestamp) {
      const timestamp = new Date().toISOString()
        .replace(/[:.]/g, '-')
        .replace('T', '_')
        .split('.')[0];
      filename += `_${timestamp}`;
    }

    return `${filename}.png`;
  }

  /**
   * Sanitize filename to remove invalid characters
   */
  private sanitizeFilename(filename: string): string {
    return filename
      .replace(/[^a-zA-Z0-9\-_]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
      .substring(0, 50); // Limit length
  }

  /**
   * Format file size for display
   */
  private formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Ensure output directory exists
   */
  private ensureOutputDirectory(): void {
    if (!fs.existsSync(this.config.outputDir)) {
      fs.mkdirSync(this.config.outputDir, { recursive: true });
      console.log(`📁 Created screenshot directory: ${this.config.outputDir}`);
    }
  }

  /**
   * Clean old screenshots (optional maintenance)
   */
  async cleanOldScreenshots(maxAgeHours: number = 24): Promise<number> {
    console.log(`🧹 Cleaning screenshots older than ${maxAgeHours} hours...`);

    let deletedCount = 0;
    const maxAgeMs = maxAgeHours * 60 * 60 * 1000;
    const now = Date.now();

    try {
      if (!fs.existsSync(this.config.outputDir)) {
        return 0;
      }

      const files = fs.readdirSync(this.config.outputDir);
      
      for (const file of files) {
        if (!file.endsWith('.png')) continue;
        
        const filePath = path.join(this.config.outputDir, file);
        const stats = fs.statSync(filePath);
        
        if (now - stats.mtime.getTime() > maxAgeMs) {
          fs.unlinkSync(filePath);
          deletedCount++;
          console.log(`🗑️ Deleted old screenshot: ${file}`);
        }
      }

      console.log(`✅ Cleaned ${deletedCount} old screenshots`);
      return deletedCount;

    } catch (error) {
      console.error('❌ Error cleaning old screenshots:', error);
      return 0;
    }
  }

  /**
   * Get screenshot statistics
   */
  getScreenshotStats(): {
    totalScreenshots: number;
    totalSize: number;
    averageSize: number;
    oldestScreenshot: string | null;
    newestScreenshot: string | null;
  } {
    try {
      if (!fs.existsSync(this.config.outputDir)) {
        return {
          totalScreenshots: 0,
          totalSize: 0,
          averageSize: 0,
          oldestScreenshot: null,
          newestScreenshot: null
        };
      }

      const files = fs.readdirSync(this.config.outputDir)
        .filter(file => file.endsWith('.png'));

      if (files.length === 0) {
        return {
          totalScreenshots: 0,
          totalSize: 0,
          averageSize: 0,
          oldestScreenshot: null,
          newestScreenshot: null
        };
      }

      let totalSize = 0;
      let oldestTime = Infinity;
      let newestTime = 0;
      let oldestFile = null;
      let newestFile = null;

      for (const file of files) {
        const filePath = path.join(this.config.outputDir, file);
        const stats = fs.statSync(filePath);
        
        totalSize += stats.size;
        
        if (stats.mtime.getTime() < oldestTime) {
          oldestTime = stats.mtime.getTime();
          oldestFile = file;
        }
        
        if (stats.mtime.getTime() > newestTime) {
          newestTime = stats.mtime.getTime();
          newestFile = file;
        }
      }

      return {
        totalScreenshots: files.length,
        totalSize,
        averageSize: Math.round(totalSize / files.length),
        oldestScreenshot: oldestFile,
        newestScreenshot: newestFile
      };

    } catch (error) {
      console.error('❌ Error getting screenshot stats:', error);
      return {
        totalScreenshots: 0,
        totalSize: 0,
        averageSize: 0,
        oldestScreenshot: null,
        newestScreenshot: null
      };
    }
  }
}