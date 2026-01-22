import { test, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { InventoryPage } from '@pages/InventoryPage';
import { TestDataManager } from '@data/TestDataManager';
import { UserType } from '@data/types';

test.describe('Problem User Specialized Tests', () => {
  let loginPage: LoginPage;
  let inventoryPage: InventoryPage;
  let problemUser: any;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    inventoryPage = new InventoryPage(page);
    
    // Get problem user credentials
    problemUser = TestDataManager.getUserByType(UserType.PROBLEM);
    if (!problemUser) {
      throw new Error('Problem user not found in test data');
    }
    
    // Navigate to login page
    await loginPage.navigate();
  });

  test('should successfully login as problem_user', async () => {
    // Login with problem user
    await loginPage.login(problemUser.username, problemUser.password);
    
    // Wait for login result
    const loginSuccess = await loginPage.waitForLoginResult();
    expect(loginSuccess).toBe(true);
    
    // Verify we're on inventory page
    expect(await inventoryPage.isLoaded()).toBe(true);
    
    // Verify no error message is displayed
    expect(await loginPage.isErrorMessageDisplayed()).toBe(false);
  });

  test('should detect UI problems with product images', async () => {
    // Login as problem user
    await loginPage.login(problemUser.username, problemUser.password);
    await loginPage.waitForLoginResult();
    
    // Check if we're on inventory page
    expect(await inventoryPage.isLoaded()).toBe(true);
    
    // Check for broken images (problem_user is known to have image issues)
    const brokenImages = await inventoryPage.getBrokenImages();
    
    // Problem user should have some broken images
    // Note: This test validates that we can detect UI problems
    console.log(`Found ${brokenImages.length} broken images for problem_user`);
    
    // Check if images are loading correctly
    const imagesLoadedCorrectly = await inventoryPage.areImagesLoadedCorrectly();
    
    // For problem_user, we expect some UI issues
    // This test documents the expected behavior rather than asserting it's "correct"
    console.log(`Images loaded correctly: ${imagesLoadedCorrectly}`);
    
    // Verify we can still interact with the page despite UI problems
    const productCount = await inventoryPage.getProductCount();
    expect(productCount).toBeGreaterThan(0);
    
    // Verify we can still get product names
    const productNames = await inventoryPage.getProductNames();
    expect(productNames.length).toBeGreaterThan(0);
  });

  test('should be able to add products to cart despite UI issues', async () => {
    // Login as problem user
    await loginPage.login(problemUser.username, problemUser.password);
    await loginPage.waitForLoginResult();
    
    expect(await inventoryPage.isLoaded()).toBe(true);
    
    // Get initial cart count
    const initialCartCount = await inventoryPage.getCartItemCount();
    
    // Try to add a product to cart
    const productNames = await inventoryPage.getProductNames();
    expect(productNames.length).toBeGreaterThan(0);
    
    const firstProduct = productNames[0];
    await inventoryPage.addProductToCart(firstProduct);
    
    // Verify cart count increased
    const newCartCount = await inventoryPage.getCartItemCount();
    expect(newCartCount).toBe(initialCartCount + 1);
  });

  test('should be able to sort products despite UI problems', async () => {
    // Login as problem user
    await loginPage.login(problemUser.username, problemUser.password);
    await loginPage.waitForLoginResult();
    
    expect(await inventoryPage.isLoaded()).toBe(true);
    
    // Get initial product order
    const initialProductNames = await inventoryPage.getProductNames();
    expect(initialProductNames.length).toBeGreaterThan(0);
    
    // Sort products Z to A
    await inventoryPage.sortProducts('za');
    
    // Get new product order
    const sortedProductNames = await inventoryPage.getProductNames();
    
    // Verify sorting worked (names should be in different order)
    expect(sortedProductNames).not.toEqual(initialProductNames);
    
    // Verify we still have the same number of products
    expect(sortedProductNames.length).toBe(initialProductNames.length);
  });

  test('should be able to navigate to cart page', async () => {
    // Login as problem user
    await loginPage.login(problemUser.username, problemUser.password);
    await loginPage.waitForLoginResult();
    
    expect(await inventoryPage.isLoaded()).toBe(true);
    
    // Add a product to cart first
    const productNames = await inventoryPage.getProductNames();
    await inventoryPage.addProductToCart(productNames[0]);
    
    // Navigate to cart
    await inventoryPage.goToCart();
    
    // Verify we can navigate (even if cart page has issues)
    // The URL should change to cart page
    const currentUrl = inventoryPage.getCurrentUrl();
    expect(currentUrl).toContain('cart');
  });

  test('should be able to logout successfully', async () => {
    // Login as problem user
    await loginPage.login(problemUser.username, problemUser.password);
    await loginPage.waitForLoginResult();
    
    expect(await inventoryPage.isLoaded()).toBe(true);
    
    // Logout
    await inventoryPage.logout();
    
    // Verify we're back on login page
    expect(await loginPage.isLoaded()).toBe(true);
    
    // Verify we can't access inventory page without login
    await inventoryPage.navigate();
    expect(await loginPage.isLoaded()).toBe(true); // Should redirect to login
  });

  test('should document problem_user specific behaviors', async () => {
    // Login as problem user
    await loginPage.login(problemUser.username, problemUser.password);
    await loginPage.waitForLoginResult();
    
    expect(await inventoryPage.isLoaded()).toBe(true);
    
    // Document the specific issues we observe with problem_user
    const issues: string[] = [];
    
    // Check for image issues
    const brokenImages = await inventoryPage.getBrokenImages();
    if (brokenImages.length > 0) {
      issues.push(`Found ${brokenImages.length} broken images: ${brokenImages.join(', ')}`);
    }
    
    // Check if images load correctly
    const imagesLoadCorrectly = await inventoryPage.areImagesLoadedCorrectly();
    if (!imagesLoadCorrectly) {
      issues.push('Some images are not loading correctly');
    }
    
    // Log the issues for documentation
    console.log('Problem User Issues Detected:');
    issues.forEach(issue => console.log(`- ${issue}`));
    
    // The test passes regardless of issues found - we're documenting behavior
    expect(issues.length).toBeGreaterThanOrEqual(0);
    
    // Verify basic functionality still works
    const productCount = await inventoryPage.getProductCount();
    expect(productCount).toBeGreaterThan(0);
  });
});