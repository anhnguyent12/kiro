import { Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { UserCredentials } from '@data/types';

/**
 * LoginPage class handles all login-related interactions
 * Extends BasePage to inherit common functionality
 */
export class LoginPage extends BasePage {
  // Selectors for login page elements
  private readonly usernameInput = '[data-test="username"]';
  private readonly passwordInput = '[data-test="password"]';
  private readonly loginButton = '[data-test="login-button"]';
  private readonly errorMessage = '[data-test="error"]';
  private readonly errorButton = '[data-test="error-button"]';
  private readonly loginContainer = '.login_container';
  private readonly loginForm = '.login_wrapper';
  private readonly loginLogo = '.login_logo';

  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to the login page
   */
  async navigate(): Promise<void> {
    try {
      await this.page.goto(this.baseUrl);
      await this.waitForPageLoad();
    } catch (error) {
      await this.handleError(error as Error, 'navigate-to-login');
    }
  }

  /**
   * Check if the login page is loaded
   * @returns Promise<boolean> - true if login page is loaded
   */
  async isLoaded(): Promise<boolean> {
    try {
      // Check for multiple elements to ensure page is fully loaded
      const isLoginContainerVisible = await this.isElementVisible(this.loginContainer);
      const isUsernameInputVisible = await this.isElementVisible(this.usernameInput);
      const isPasswordInputVisible = await this.isElementVisible(this.passwordInput);
      const isLoginButtonVisible = await this.isElementVisible(this.loginButton);
      
      return isLoginContainerVisible && 
             isUsernameInputVisible && 
             isPasswordInputVisible && 
             isLoginButtonVisible;
    } catch (error) {
      console.error('Error checking if login page is loaded:', error);
      return false;
    }
  }

  /**
   * Perform login with username and password
   * @param username - Username to login with
   * @param password - Password to login with
   */
  async login(username: string, password: string): Promise<void> {
    try {
      // Clear any existing error messages first
      await this.clearErrorMessage();
      
      // Fill username
      await this.fillInput(this.usernameInput, username);
      
      // Fill password
      await this.fillInput(this.passwordInput, password);
      
      // Click login button
      await this.clickElement(this.loginButton);
      
      // Wait for navigation or error message
      await this.page.waitForTimeout(1000); // Small wait for page transition
      
    } catch (error) {
      await this.handleError(error as Error, 'login-attempt');
    }
  }

  /**
   * Login using UserCredentials object
   * @param credentials - UserCredentials object containing username and password
   */
  async loginWithCredentials(credentials: UserCredentials): Promise<void> {
    await this.login(credentials.username, credentials.password);
  }

  /**
   * Get error message text if present
   * @returns Promise<string> - Error message text or empty string if no error
   */
  async getErrorMessage(): Promise<string> {
    try {
      if (await this.isElementVisible(this.errorMessage)) {
        return await this.getText(this.errorMessage);
      }
      return '';
    } catch (error) {
      console.error('Error getting error message:', error);
      return '';
    }
  }

  /**
   * Check if error message is displayed
   * @returns Promise<boolean> - true if error message is visible
   */
  async isErrorMessageDisplayed(): Promise<boolean> {
    try {
      return await this.isElementVisible(this.errorMessage);
    } catch (error) {
      console.error('Error checking if error message is displayed:', error);
      return false;
    }
  }

  /**
   * Clear error message by clicking the error button (X)
   */
  async clearErrorMessage(): Promise<void> {
    try {
      if (await this.isElementVisible(this.errorButton)) {
        await this.clickElement(this.errorButton);
        // Wait for error message to disappear
        await this.page.waitForSelector(this.errorMessage, { 
          state: 'hidden', 
          timeout: 5000 
        });
      }
    } catch (error) {
      // Error clearing is not critical, just log it
      console.warn('Could not clear error message:', error);
    }
  }

  /**
   * Check if login form is visible and interactive
   * @returns Promise<boolean> - true if login form is ready for interaction
   */
  async isLoginFormVisible(): Promise<boolean> {
    try {
      const isFormVisible = await this.isElementVisible(this.loginForm);
      const isUsernameEnabled = await this.isElementEnabled(this.usernameInput);
      const isPasswordEnabled = await this.isElementEnabled(this.passwordInput);
      const isLoginButtonEnabled = await this.isElementEnabled(this.loginButton);
      
      return isFormVisible && isUsernameEnabled && isPasswordEnabled && isLoginButtonEnabled;
    } catch (error) {
      console.error('Error checking login form visibility:', error);
      return false;
    }
  }

  /**
   * Get the current value of username input
   * @returns Promise<string> - Current username input value
   */
  async getUsernameValue(): Promise<string> {
    try {
      return await this.page.inputValue(this.usernameInput);
    } catch (error) {
      console.error('Error getting username value:', error);
      return '';
    }
  }

  /**
   * Get the current value of password input
   * @returns Promise<string> - Current password input value
   */
  async getPasswordValue(): Promise<string> {
    try {
      return await this.page.inputValue(this.passwordInput);
    } catch (error) {
      console.error('Error getting password value:', error);
      return '';
    }
  }

  /**
   * Clear username input field
   */
  async clearUsername(): Promise<void> {
    try {
      await this.page.fill(this.usernameInput, '');
    } catch (error) {
      await this.handleError(error as Error, 'clear-username');
    }
  }

  /**
   * Clear password input field
   */
  async clearPassword(): Promise<void> {
    try {
      await this.page.fill(this.passwordInput, '');
    } catch (error) {
      await this.handleError(error as Error, 'clear-password');
    }
  }

  /**
   * Clear both username and password fields
   */
  async clearForm(): Promise<void> {
    await this.clearUsername();
    await this.clearPassword();
  }

  /**
   * Validate form inputs before submission
   * @param username - Username to validate
   * @param password - Password to validate
   * @returns Object containing validation results
   */
  validateFormInputs(username: string, password: string): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];
    
    if (!username || username.trim() === '') {
      errors.push('Username is required');
    }
    
    if (!password || password.trim() === '') {
      errors.push('Password is required');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Check if login button is enabled
   * @returns Promise<boolean> - true if login button is enabled
   */
  async isLoginButtonEnabled(): Promise<boolean> {
    try {
      return await this.isElementEnabled(this.loginButton);
    } catch (error) {
      console.error('Error checking login button state:', error);
      return false;
    }
  }

  /**
   * Get login page title
   * @returns Promise<string> - Page title
   */
  async getLoginPageTitle(): Promise<string> {
    try {
      return await this.getPageTitle();
    } catch (error) {
      console.error('Error getting login page title:', error);
      return '';
    }
  }

  /**
   * Check if login logo is visible
   * @returns Promise<boolean> - true if logo is visible
   */
  async isLogoVisible(): Promise<boolean> {
    try {
      return await this.isElementVisible(this.loginLogo);
    } catch (error) {
      console.error('Error checking logo visibility:', error);
      return false;
    }
  }

  /**
   * Wait for login to complete (either success or error)
   * @param timeout - Timeout in milliseconds (default: 10000)
   * @returns Promise<boolean> - true if login was successful (redirected), false if error occurred
   */
  async waitForLoginResult(timeout: number = 10000): Promise<boolean> {
    try {
      // Wait for either navigation away from login page or error message
      await Promise.race([
        // Wait for navigation away from login page (success)
        this.page.waitForURL(url => !url.toString().includes('saucedemo.com') || url.toString().includes('inventory'), { timeout }),
        // Wait for error message (failure)
        this.page.waitForSelector(this.errorMessage, { state: 'visible', timeout })
      ]);
      
      // Check if we're still on login page (error occurred) or navigated away (success)
      const currentUrl = this.getCurrentUrl();
      return !currentUrl.includes('saucedemo.com') || currentUrl.includes('inventory');
      
    } catch (error) {
      // Timeout occurred, check current state
      const hasError = await this.isErrorMessageDisplayed();
      return !hasError; // If no error, assume success
    }
  }

  /**
   * Perform login and wait for result
   * @param username - Username to login with
   * @param password - Password to login with
   * @returns Promise<boolean> - true if login was successful
   */
  async loginAndWaitForResult(username: string, password: string): Promise<boolean> {
    await this.login(username, password);
    return await this.waitForLoginResult();
  }

  /**
   * Get all accepted usernames from the login page (if displayed)
   * This method scrapes the accepted usernames shown on the login page
   * @returns Promise<string[]> - Array of accepted usernames
   */
  async getAcceptedUsernames(): Promise<string[]> {
    try {
      // Look for the credentials section on the login page
      const credentialsSelector = '.login_credentials';
      if (await this.isElementVisible(credentialsSelector)) {
        const credentialsText = await this.getText(credentialsSelector);
        // Extract usernames from the text
        const lines = credentialsText.split('\n');
        const usernames: string[] = [];
        
        for (const line of lines) {
          const trimmedLine = line.trim();
          if (trimmedLine && !trimmedLine.includes('Accepted usernames are:') && !trimmedLine.includes('Password for all users:')) {
            usernames.push(trimmedLine);
          }
        }
        
        return usernames;
      }
      return [];
    } catch (error) {
      console.error('Error getting accepted usernames:', error);
      return [];
    }
  }

  /**
   * Get the password hint from the login page (if displayed)
   * @returns Promise<string> - Password hint text
   */
  async getPasswordHint(): Promise<string> {
    try {
      const passwordSelector = '.login_password';
      if (await this.isElementVisible(passwordSelector)) {
        return await this.getText(passwordSelector);
      }
      return '';
    } catch (error) {
      console.error('Error getting password hint:', error);
      return '';
    }
  }
}