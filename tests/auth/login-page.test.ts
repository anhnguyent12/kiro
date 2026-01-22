import { test, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { TestDataManager } from '@data/TestDataManager';

test.describe('LoginPage Unit Tests', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.navigate();
  });

  test('should load login page correctly', async () => {
    // Verify page is loaded
    expect(await loginPage.isLoaded()).toBe(true);
    
    // Verify login form is visible
    expect(await loginPage.isLoginFormVisible()).toBe(true);
    
    // Verify logo is visible
    expect(await loginPage.isLogoVisible()).toBe(true);
    
    // Verify login button is enabled
    expect(await loginPage.isLoginButtonEnabled()).toBe(true);
  });

  test('should successfully login with valid standard user', async () => {
    const standardUser = TestDataManager.getStandardUser();
    
    // Perform login
    await loginPage.login(standardUser.username, standardUser.password);
    
    // Wait for login result
    const loginSuccess = await loginPage.waitForLoginResult();
    expect(loginSuccess).toBe(true);
    
    // Verify no error message is displayed
    expect(await loginPage.isErrorMessageDisplayed()).toBe(false);
  });

  test('should show error message for locked out user', async () => {
    const lockedOutUser = TestDataManager.getLockedOutUser();
    
    // Perform login
    await loginPage.login(lockedOutUser.username, lockedOutUser.password);
    
    // Wait for error message to appear
    await expect(async () => {
      expect(await loginPage.isErrorMessageDisplayed()).toBe(true);
    }).toPass({ timeout: 5000 });
    
    // Verify error message content
    const errorMessage = await loginPage.getErrorMessage();
    expect(errorMessage).toContain('locked out');
  });

  test('should show error message for invalid credentials', async () => {
    const invalidCredentials = TestDataManager.getInvalidCredentials()[0]; // invalid_user
    
    // Perform login
    await loginPage.login(invalidCredentials.username, invalidCredentials.password);
    
    // Wait for error message to appear
    await expect(async () => {
      expect(await loginPage.isErrorMessageDisplayed()).toBe(true);
    }).toPass({ timeout: 5000 });
    
    // Verify error message content
    const errorMessage = await loginPage.getErrorMessage();
    expect(errorMessage).toContain('do not match');
  });

  test('should validate form inputs correctly', async () => {
    // Test empty username
    const validation1 = loginPage.validateFormInputs('', 'password');
    expect(validation1.isValid).toBe(false);
    expect(validation1.errors).toContain('Username is required');
    
    // Test empty password
    const validation2 = loginPage.validateFormInputs('username', '');
    expect(validation2.isValid).toBe(false);
    expect(validation2.errors).toContain('Password is required');
    
    // Test both empty
    const validation3 = loginPage.validateFormInputs('', '');
    expect(validation3.isValid).toBe(false);
    expect(validation3.errors).toContain('Username is required');
    expect(validation3.errors).toContain('Password is required');
    
    // Test valid inputs
    const validation4 = loginPage.validateFormInputs('username', 'password');
    expect(validation4.isValid).toBe(true);
    expect(validation4.errors).toHaveLength(0);
  });

  test('should clear form inputs correctly', async () => {
    // Fill form with data
    await loginPage.login('test_user', 'test_password');
    
    // Verify inputs have values
    expect(await loginPage.getUsernameValue()).toBe('test_user');
    expect(await loginPage.getPasswordValue()).toBe('test_password');
    
    // Clear form
    await loginPage.clearForm();
    
    // Verify inputs are cleared
    expect(await loginPage.getUsernameValue()).toBe('');
    expect(await loginPage.getPasswordValue()).toBe('');
  });

  test('should clear error message when clicking error button', async () => {
    // Trigger an error first
    await loginPage.login('invalid_user', 'invalid_password');
    
    // Wait for error to appear
    await expect(async () => {
      expect(await loginPage.isErrorMessageDisplayed()).toBe(true);
    }).toPass({ timeout: 5000 });
    
    // Clear error message
    await loginPage.clearErrorMessage();
    
    // Verify error message is cleared
    expect(await loginPage.isErrorMessageDisplayed()).toBe(false);
  });

  test('should login with UserCredentials object', async () => {
    const standardUser = TestDataManager.getStandardUser();
    
    // Login using credentials object
    await loginPage.loginWithCredentials(standardUser);
    
    // Wait for login result
    const loginSuccess = await loginPage.waitForLoginResult();
    expect(loginSuccess).toBe(true);
  });

  test('should handle login and wait for result in one method', async () => {
    const standardUser = TestDataManager.getStandardUser();
    
    // Login and wait for result
    const loginSuccess = await loginPage.loginAndWaitForResult(
      standardUser.username, 
      standardUser.password
    );
    
    expect(loginSuccess).toBe(true);
  });
});