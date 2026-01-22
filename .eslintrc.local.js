// Optional: Use this configuration to suppress 'any' warnings temporarily
// Copy this to .eslintrc.js if you want to focus on functionality over strict typing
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
    browser: true,
  },
  rules: {
    '@typescript-eslint/no-unused-vars': 'error',
    '@typescript-eslint/no-explicit-any': 'off', // Suppress 'any' warnings
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-empty-function': 'warn',
    'prefer-const': 'error',
    'no-var': 'error',
    'no-case-declarations': 'error',
    'no-empty-pattern': 'error',
    'no-undef': 'off',
  },
  ignorePatterns: [
    'node_modules/',
    'dist/',
    'reports/',
    'test-results/',
    'scripts/',
    '*.js'
  ],
};