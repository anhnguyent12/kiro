/**
 * Test configuration constants and settings
 */

export interface TestConfig {
  baseUrl: string;
  timeout: {
    default: number;
    navigation: number;
    action: number;
  };
  retries: {
    ci: number;
    local: number;
  };
  browsers: string[];
  viewport: {
    width: number;
    height: number;
  };
  screenshots: {
    mode: 'off' | 'only-on-failure' | 'on';
    fullPage: boolean;
  };
  video: {
    mode: 'off' | 'on' | 'retain-on-failure' | 'on-first-retry';
    size: { width: number; height: number };
  };
}

export const testConfig: TestConfig = {
  baseUrl: 'https://www.saucedemo.com',
  timeout: {
    default: 30000,
    navigation: 30000,
    action: 10000
  },
  retries: {
    ci: 2,
    local: 0
  },
  browsers: ['chromium', 'firefox', 'webkit'],
  viewport: {
    width: 1280,
    height: 720
  },
  screenshots: {
    mode: 'only-on-failure',
    fullPage: true
  },
  video: {
    mode: 'retain-on-failure',
    size: { width: 1280, height: 720 }
  }
};

export const environments = {
  production: {
    baseUrl: 'https://www.saucedemo.com',
    name: 'Production'
  },
  staging: {
    baseUrl: 'https://www.saucedemo.com', // Same for demo purposes
    name: 'Staging'
  }
};

export const getCurrentEnvironment = () => {
  const env = process.env.TEST_ENV || 'production';
  return environments[env as keyof typeof environments] || environments.production;
};