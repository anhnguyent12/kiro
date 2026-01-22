/**
 * Parallel execution configuration and optimization utilities
 * Provides settings and utilities for optimizing test execution performance
 */

import { Project, Page } from '@playwright/test';
import os from 'os';

export interface ParallelConfig {
  maxWorkers: number;
  minWorkers: number;
  workerTimeout: number;
  testIsolation: {
    enabled: boolean;
    storageState: string | null;
    contextOptions: any;
  };
  performance: {
    enableTracing: boolean;
    enableVideo: boolean;
    enableScreenshots: boolean;
    retryStrategy: 'linear' | 'exponential';
    maxRetries: number;
  };
  resourceOptimization: {
    enableSharding: boolean;
    shardCount: number;
    enableLoadBalancing: boolean;
    memoryThreshold: number; // MB
  };
}

/**
 * Get optimal worker configuration based on environment and system resources
 */
export function getOptimalWorkerConfig(): { workers: number; timeout: number } {
  const cpuCount = os.cpus().length;
  const totalMemoryGB = os.totalmem() / (1024 * 1024 * 1024);
  const isCI = !!process.env.CI;
  const isCILimited = process.env.CI_LIMITED === 'true'; // For resource-constrained CI
  
  let workers: number;
  let timeout: number;
  
  if (isCI) {
    if (isCILimited) {
      // Resource-constrained CI (e.g., free tier)
      workers = Math.min(2, cpuCount);
      timeout = 60000; // Longer timeout for slower CI
    } else {
      // Standard CI environment
      workers = Math.min(4, Math.max(2, Math.floor(cpuCount * 0.8)));
      timeout = 45000;
    }
  } else {
    // Local development
    if (totalMemoryGB < 8) {
      // Low memory system
      workers = Math.max(1, Math.floor(cpuCount * 0.5));
      timeout = 30000;
    } else if (totalMemoryGB >= 16) {
      // High memory system
      workers = Math.max(2, Math.floor(cpuCount * 0.8));
      timeout = 30000;
    } else {
      // Standard system
      workers = Math.max(1, Math.floor(cpuCount * 0.75));
      timeout = 30000;
    }
  }
  
  return { workers, timeout };
}

/**
 * Get parallel configuration based on environment
 */
export function getParallelConfig(): ParallelConfig {
  const isCI = !!process.env.CI;
  const isDevelopment = process.env.NODE_ENV === 'development';
  const { workers } = getOptimalWorkerConfig();
  
  return {
    maxWorkers: workers,
    minWorkers: 1,
    workerTimeout: isCI ? 60000 : 45000,
    testIsolation: {
      enabled: true,
      storageState: null, // Each test gets fresh storage
      contextOptions: {
        // Isolation settings
        ignoreHTTPSErrors: true,
        bypassCSP: false,
        reducedMotion: 'reduce', // Reduce animations for faster tests
        forcedColors: 'none'
      }
    },
    performance: {
      enableTracing: !isCI || process.env.ENABLE_TRACE === 'true',
      enableVideo: isDevelopment ? false : isCI, // Only in CI for debugging
      enableScreenshots: true,
      retryStrategy: isCI ? 'exponential' : 'linear',
      maxRetries: isCI ? 3 : 1
    },
    resourceOptimization: {
      enableSharding: workers > 4,
      shardCount: Math.ceil(workers / 2),
      enableLoadBalancing: true,
      memoryThreshold: 512 // MB per worker
    }
  };
}

/**
 * Create optimized project configurations for parallel execution
 */
export function createOptimizedProjects(): Project[] {
  const config = getParallelConfig();
  const baseProject = {
    use: {
      ...config.testIsolation.contextOptions,
      trace: config.performance.enableTracing ? 'on-first-retry' : 'off',
      video: config.performance.enableVideo ? 'retain-on-failure' : 'off',
      screenshot: config.performance.enableScreenshots ? 'only-on-failure' : 'off'
    }
  };
  
  return [
    {
      name: 'chromium-parallel',
      ...baseProject,
      use: {
        ...baseProject.use,
        channel: 'chrome',
        launchOptions: {
          args: [
            '--disable-web-security',
            '--disable-features=VizDisplayCompositor',
            '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows',
            '--disable-renderer-backgrounding',
            '--no-sandbox', // For CI environments
            '--disable-dev-shm-usage' // For CI environments with limited /dev/shm
          ]
        }
      }
    },
    {
      name: 'firefox-parallel',
      ...baseProject,
      use: {
        ...baseProject.use,
        browserName: 'firefox',
        launchOptions: {
          firefoxUserPrefs: {
            'security.tls.insecure_fallback_hosts': 'www.saucedemo.com',
            'media.navigator.streams.fake': true, // Disable media prompts
            'media.navigator.permission.disabled': true
          }
        }
      }
    },
    {
      name: 'webkit-parallel',
      ...baseProject,
      use: {
        ...baseProject.use,
        browserName: 'webkit',
        launchOptions: {
          // WebKit specific optimizations
        }
      }
    }
  ];
}

/**
 * Get test execution strategy based on test type and environment
 */
export function getExecutionStrategy(testType: 'unit' | 'integration' | 'e2e' | 'performance'): {
  parallel: boolean;
  workers: number;
  timeout: number;
  retries: number;
} {
  const config = getParallelConfig();
  const isCI = !!process.env.CI;
  
  switch (testType) {
    case 'unit':
      return {
        parallel: true,
        workers: config.maxWorkers,
        timeout: 15000,
        retries: isCI ? 2 : 0
      };
    
    case 'integration':
      return {
        parallel: true,
        workers: Math.max(1, Math.floor(config.maxWorkers * 0.75)),
        timeout: 30000,
        retries: isCI ? 2 : 1
      };
    
    case 'e2e':
      return {
        parallel: true,
        workers: Math.max(1, Math.floor(config.maxWorkers * 0.5)),
        timeout: 60000,
        retries: isCI ? 3 : 1
      };
    
    case 'performance':
      return {
        parallel: false, // Performance tests should run sequentially
        workers: 1,
        timeout: 120000,
        retries: 0 // No retries for performance tests
      };
    
    default:
      return {
        parallel: true,
        workers: config.maxWorkers,
        timeout: 30000,
        retries: isCI ? 2 : 1
      };
  }
}

/**
 * Monitor and log resource usage during test execution
 */
export class ResourceMonitor {
  private startTime: number;
  private startMemory: NodeJS.MemoryUsage;
  
  constructor() {
    this.startTime = Date.now();
    this.startMemory = process.memoryUsage();
  }
  
  getResourceUsage() {
    const currentTime = Date.now();
    const currentMemory = process.memoryUsage();
    
    return {
      executionTime: currentTime - this.startTime,
      memoryUsage: {
        heapUsed: Math.round((currentMemory.heapUsed - this.startMemory.heapUsed) / 1024 / 1024),
        heapTotal: Math.round((currentMemory.heapTotal - this.startMemory.heapTotal) / 1024 / 1024),
        external: Math.round((currentMemory.external - this.startMemory.external) / 1024 / 1024),
        rss: Math.round((currentMemory.rss - this.startMemory.rss) / 1024 / 1024)
      },
      systemInfo: {
        cpuCount: os.cpus().length,
        totalMemoryGB: Math.round(os.totalmem() / 1024 / 1024 / 1024),
        freeMemoryGB: Math.round(os.freemem() / 1024 / 1024 / 1024),
        loadAverage: os.loadavg()
      }
    };
  }
  
  logResourceUsage(context: string = 'Test execution') {
    const usage = this.getResourceUsage();
    console.log(`\n=== ${context} Resource Usage ===`);
    console.log(`Execution Time: ${usage.executionTime}ms`);
    console.log(`Memory Delta - Heap: ${usage.memoryUsage.heapUsed}MB, RSS: ${usage.memoryUsage.rss}MB`);
    console.log(`System - CPUs: ${usage.systemInfo.cpuCount}, Memory: ${usage.systemInfo.freeMemoryGB}GB free / ${usage.systemInfo.totalMemoryGB}GB total`);
    console.log(`Load Average: ${usage.systemInfo.loadAverage.map(l => l.toFixed(2)).join(', ')}`);
  }
}

/**
 * Test isolation utilities for parallel execution
 */
export class TestIsolation {
  /**
   * Create isolated browser context with optimized settings
   */
  static async createIsolatedContext(browser: any, options: any = {}) {
    const config = getParallelConfig();
    
    return await browser.newContext({
      ...config.testIsolation.contextOptions,
      ...options,
      // Ensure each context is completely isolated
      storageState: undefined, // No shared storage
      permissions: [], // No permissions by default
      geolocation: undefined, // No geolocation
      colorScheme: 'light', // Consistent color scheme
      reducedMotion: 'reduce' // Reduce animations for speed
    });
  }
  
  /**
   * Clean up context resources
   */
  static async cleanupContext(context: any) {
    try {
      // Clear all storage
      await context.clearCookies();
      await context.clearPermissions();
      
      // Close all pages
      const pages = context.pages();
      await Promise.all(pages.map((page: Page) => page.close()));
      
      // Close context
      await context.close();
    } catch (error) {
      console.warn('Error during context cleanup:', error);
    }
  }
}

/**
 * Load balancing utilities for test distribution
 */
export class LoadBalancer {
  private static testExecutionTimes: Map<string, number[]> = new Map();
  
  /**
   * Record test execution time for load balancing
   */
  static recordTestTime(testName: string, executionTime: number) {
    if (!this.testExecutionTimes.has(testName)) {
      this.testExecutionTimes.set(testName, []);
    }
    
    const times = this.testExecutionTimes.get(testName)!;
    times.push(executionTime);
    
    // Keep only last 10 execution times
    if (times.length > 10) {
      times.shift();
    }
  }
  
  /**
   * Get average execution time for a test
   */
  static getAverageTestTime(testName: string): number {
    const times = this.testExecutionTimes.get(testName);
    if (!times || times.length === 0) {
      return 30000; // Default 30 seconds
    }
    
    return times.reduce((sum, time) => sum + time, 0) / times.length;
  }
  
  /**
   * Suggest optimal test distribution across workers
   */
  static suggestTestDistribution(testNames: string[], workerCount: number): string[][] {
    const testTimes = testNames.map(name => ({
      name,
      avgTime: this.getAverageTestTime(name)
    }));
    
    // Sort tests by execution time (longest first)
    testTimes.sort((a, b) => b.avgTime - a.avgTime);
    
    // Distribute tests across workers using greedy algorithm
    const workers: Array<{ tests: string[]; totalTime: number }> = Array(workerCount)
      .fill(null)
      .map(() => ({ tests: [], totalTime: 0 }));
    
    for (const test of testTimes) {
      // Find worker with least total time
      const worker = workers.reduce((min, current) => 
        current.totalTime < min.totalTime ? current : min
      );
      
      worker.tests.push(test.name);
      worker.totalTime += test.avgTime;
    }
    
    return workers.map(worker => worker.tests);
  }
}