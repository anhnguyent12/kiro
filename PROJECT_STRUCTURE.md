# Project Structure

This document describes the organization and purpose of directories and files in the Saucedemo automation testing framework.

## Directory Structure

```
saucedemo-automation/
├── .github/
│   └── workflows/          # GitHub Actions CI/CD workflows
├── .kiro/
│   └── specs/              # Kiro specification documents
├── config/                 # Configuration files
│   ├── global-setup.ts     # Global test setup
│   ├── global-teardown.ts  # Global test teardown
│   └── test-config.ts      # Test configuration constants
├── data/                   # Test data and fixtures
├── pages/                  # Page Object Model classes
│   ├── BasePage.ts         # Base page class for common functionality
│   ├── LoginPage.ts        # Login page object
│   └── InventoryPage.ts    # Main inventory/product listing page
├── reports/                # Generated test reports (auto-created)
├── test-results/           # Test execution artifacts (auto-created)
├── tests/                  # Test files organized by feature
│   ├── auth/               # Authentication and login tests
│   ├── cart/               # Shopping cart functionality tests
│   ├── checkout/           # Checkout process tests
│   └── cross-browser/      # Cross-browser compatibility tests
├── utils/                  # Utility functions and helpers
├── .env.example            # Environment configuration template
├── .eslintrc.js            # ESLint configuration
├── .gitignore              # Git ignore rules
├── .prettierrc             # Prettier formatting configuration
├── package.json            # Node.js dependencies and scripts
├── playwright.config.ts    # Playwright test configuration
├── README.md               # Project documentation
└── tsconfig.json           # TypeScript configuration
```

## Key Files

### Configuration Files

- **`playwright.config.ts`**: Main Playwright configuration with browser settings, reporters, and test execution options
- **`tsconfig.json`**: TypeScript compiler configuration with path mappings and build settings
- **`config/test-config.ts`**: Centralized test configuration constants and environment settings
- **`config/global-setup.ts`**: Global setup that runs once before all tests
- **`config/global-teardown.ts`**: Global teardown that runs once after all tests

### Development Files

- **`.eslintrc.js`**: Code linting rules for TypeScript
- **`.prettierrc`**: Code formatting configuration
- **`.env.example`**: Template for environment variables
- **`package.json`**: Dependencies, scripts, and project metadata

### Documentation

- **`README.md`**: Main project documentation with setup and usage instructions
- **`PROJECT_STRUCTURE.md`**: This file - explains project organization
- **`.kiro/specs/`**: Detailed specification documents (requirements, design, tasks)

## Naming Conventions

### Files and Directories

- **Test files**: `*.test.ts` (e.g., `login.test.ts`)
- **Page objects**: `*.page.ts` (e.g., `login.page.ts`)
- **Utility files**: `*.util.ts` or `*.helper.ts`
- **Configuration files**: `*.config.ts`
- **Data files**: `*.data.ts` or `*.json`

### TypeScript

- **Classes**: PascalCase (e.g., `LoginPage`, `TestDataManager`)
- **Methods and variables**: camelCase (e.g., `loginUser`, `isVisible`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `DEFAULT_TIMEOUT`)
- **Interfaces**: PascalCase with 'I' prefix optional (e.g., `User`, `TestConfig`)

## Import Path Mappings

The project uses TypeScript path mappings for cleaner imports:

```typescript
// Instead of: import { LoginPage } from '../../pages/LoginPage'
import { LoginPage } from '@pages/LoginPage';

// Available mappings:
import { ... } from '@pages/*';    // pages/
import { ... } from '@tests/*';    // tests/
import { ... } from '@data/*';     // data/
import { ... } from '@utils/*';    // utils/
import { ... } from '@config/*';   // config/
```

## Generated Directories

These directories are created automatically during test execution:

- **`reports/`**: HTML, JSON, and JUnit test reports
- **`test-results/`**: Screenshots, videos, traces, and other test artifacts
- **`dist/`**: TypeScript compilation output (if using build command)

## Best Practices

1. **Page Objects**: Keep page objects in their respective feature directories
2. **Test Organization**: Group tests by feature/functionality
3. **Data Management**: Store test data in the `data/` directory
4. **Utilities**: Place reusable functions in `utils/`
5. **Configuration**: Centralize configuration in `config/`
6. **Documentation**: Update this file when adding new directories or changing structure