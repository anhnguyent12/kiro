module.exports = {
  parser: '@typescript-eslint/parser',
  extends: [
    'eslint:recommended',
  ],
  plugins: ['@typescript-eslint'],
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    project: './tsconfig.json',
  },
  env: {
    node: true,
    es2022: true,
    browser: true, // Add browser environment for DOM globals
  },
  rules: {
    '@typescript-eslint/no-unused-vars': 'error',
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-empty-function': 'warn',
    'prefer-const': 'error',
    'no-var': 'error',
    'no-case-declarations': 'error',
    'no-empty-pattern': 'error',
    'no-undef': 'off', // Turn off no-undef as TypeScript handles this
  },
  ignorePatterns: [
    'node_modules/',
    'dist/',
    'reports/',
    'test-results/',
    'scripts/', // Ignore scripts directory to avoid TSConfig issues
    '*.js'
  ],
};