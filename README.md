# Saucedemo Automation Testing Framework

Automation testing framework for [saucedemo.com](https://www.saucedemo.com) using Playwright with TypeScript.

## 🚀 Features

- **Cross-browser testing**: Chrome, Firefox, Safari, and mobile browsers
- **Page Object Model**: Maintainable and scalable test architecture
- **TypeScript**: Type-safe test development
- **Comprehensive reporting**: HTML, JSON, and JUnit reports
- **CI/CD ready**: GitHub Actions integration
- **Parallel execution**: Fast test execution with configurable workers
- **Property-based testing**: Comprehensive correctness validation

## 📁 Project Structure

```
saucedemo-automation/
├── tests/                 # Test files organized by feature
│   ├── auth/              # Authentication tests
│   ├── cart/              # Shopping cart tests
│   ├── checkout/          # Checkout process tests
│   └── cross-browser/     # Cross-browser compatibility tests
├── pages/                 # Page Object Model classes
│   ├── BasePage.ts        # Base page class for common functionality
│   ├── LoginPage.ts       # Login page object
│   └── InventoryPage.ts   # Main inventory/product listing page
├── data/                  # Test data and fixtures
├── utils/                 # Utility functions and helpers
├── config/                # Configuration files
├── reports/               # Generated test reports
└── .github/workflows/     # CI/CD workflows
```

## 🛠️ Setup

### Prerequisites

- Node.js 18+ 
- npm or yarn
- TypeScript 4.5+ (for DOM type support)

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Install Playwright browsers:
   ```bash
   npm run setup
   ```

4. Copy environment configuration:
   ```bash
   cp .env.example .env
   ```

### TypeScript Configuration

The project uses TypeScript with ES2022 target and includes DOM libraries for full browser API support:
- `ES2022` - Modern JavaScript features
- `DOM` - Browser DOM APIs (document, window, etc.)
- `DOM.Iterable` - Iterable DOM collections support

This configuration ensures type safety when working with browser APIs in Playwright tests.

## 🧪 Running Tests

### Basic Commands

```bash
# Run all tests
npm test

# Run tests in headed mode (visible browser)
npm run test:headed

# Run tests in debug mode
npm run test:debug

# Run specific browser tests
npm run test:chromium
npm run test:firefox
npm run test:webkit

# Run mobile browser tests
npm run test:mobile
```

### Feature-specific Tests

```bash
# Authentication tests
npm run test:auth

# Shopping cart tests
npm run test:cart

# Checkout process tests
npm run test:checkout

# Cross-browser compatibility tests
npm run test:cross-browser
```

### Execution Modes

```bash
# Parallel execution (default)
npm run test:parallel

# Serial execution
npm run test:serial
```

## 📊 Reports

### View Reports

```bash
# Open HTML report
npm run test:report

# View JSON report in terminal
npm run test:report:json
```

### Report Locations

- **HTML Report**: `reports/html-report/index.html`
- **JSON Report**: `reports/test-results.json`
- **JUnit Report**: `reports/junit-results.xml`
- **Test Summary**: `reports/test-summary.json`

## 🔧 Configuration

### Environment Variables

Configure tests using `.env` file:

```env
TEST_ENV=production
BASE_URL=https://www.saucedemo.com
HEADLESS=true
BROWSER=chromium
WORKERS=4
```

### Playwright Configuration

Main configuration in `playwright.config.ts`:

- Browser settings
- Timeout configurations
- Reporter settings
- Global setup/teardown

## 🏗️ Development

### Code Quality

```bash
# Type checking
npm run build

# Linting
npm run lint

# Code formatting
npm run format
```

### Clean Up

```bash
# Clean all generated files
npm run clean

# Clean only reports
npm run clean:reports

# Clean only test results
npm run clean:results
```

## 🚀 CI/CD Integration

The framework is configured for GitHub Actions with:

- Multi-browser test matrix
- Artifact collection for failed tests
- Automatic report generation
- Deployment blocking on test failures

## 📋 Test Users

The framework supports testing with different user types:

- `standard_user`: Normal functionality testing
- `locked_out_user`: Access denial testing  
- `problem_user`: Issue detection testing
- `performance_glitch_user`: Performance testing

## 🎯 Testing Strategy

### Dual Testing Approach

- **Unit Tests**: Specific examples and edge cases
- **Property Tests**: Universal properties across all inputs

### Coverage Areas

- Authentication and authorization
- Product browsing and selection
- Shopping cart management
- Checkout process
- Cross-browser compatibility
- Responsive design
- Performance validation

## 📚 Documentation

- [Requirements](/.kiro/specs/saucedemo-automation/requirements.md)
- [Design Document](/.kiro/specs/saucedemo-automation/design.md)
- [Implementation Tasks](/.kiro/specs/saucedemo-automation/tasks.md)

## 🤝 Contributing

1. Follow the Page Object Model pattern
2. Write both unit and property tests
3. Ensure cross-browser compatibility
4. Update documentation as needed
5. Run tests before submitting changes

## 📄 License

MIT License - see LICENSE file for details