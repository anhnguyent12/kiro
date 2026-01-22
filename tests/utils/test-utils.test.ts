import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { TestUtils, TestStatus } from '@utils/TestUtils';

test.describe('TestUtils Tests', () => {
  test('should generate random string', () => {
    const randomString = TestUtils.generateRandomString(10);
    expect(randomString).toHaveLength(10);
    expect(typeof randomString).toBe('string');
  });

  test('should generate test report', () => {
    const testResults = [
      {
        testName: 'Sample Test 1',
        status: TestStatus.PASSED,
        duration: 1000,
        browser: 'chromium',
        user: 'standard_user',
        startTime: new Date(),
        endTime: new Date()
      }
    ];
    
    TestUtils.generateTestReport(testResults);
    
    const reportPath = path.join('reports', 'test-summary.json');
    expect(fs.existsSync(reportPath)).toBeTruthy();
  });
});