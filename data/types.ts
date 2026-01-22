/**
 * Type definitions for test data and models
 */

export enum UserType {
  STANDARD = 'standard_user',
  LOCKED_OUT = 'locked_out_user',
  PROBLEM = 'problem_user',
  PERFORMANCE_GLITCH = 'performance_glitch_user'
}

export interface UserBehavior {
  canLogin: boolean;
  hasPerformanceIssues: boolean;
  hasUIProblems: boolean;
  isLocked: boolean;
}

export interface User {
  username: string;
  password: string;
  userType: UserType;
  expectedBehavior: UserBehavior;
}

export interface UserCredentials {
  username: string;
  password: string;
  userType: UserType;
}

export interface InvalidCredentials {
  username: string;
  password: string;
  expectedError: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageSrc: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface CheckoutInfo {
  firstName: string;
  lastName: string;
  postalCode: string;
}

export interface OrderSummary {
  items: CartItem[];
  itemTotal: number;
  tax: number;
  total: number;
}

export enum TestStatus {
  PASSED = 'passed',
  FAILED = 'failed',
  SKIPPED = 'skipped'
}

export interface TestResult {
  testName: string;
  status: TestStatus;
  duration: number;
  browser: string;
  user: string;
  error?: string;
  screenshot?: string;
}