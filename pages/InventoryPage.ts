import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * InventoryPage class handles all inventory/product listing interactions
 * Extends BasePage to inherit common functionality
 */
export class InventoryPage extends BasePage {
  // Selectors for inventory page elements
  private readonly inventoryContainer = '.inventory_container';
  private readonly inventoryList = '.inventory_list';
  private readonly inventoryItems = '.inventory_item';
  private readonly productNames = '.inventory_item_name';
  private readonly productPrices = '.inventory_item_price';
  private readonly addToCartButtons = '[data-test^="add-to-cart"]';
  private readonly cartBadge = '.shopping_cart_badge';
  private readonly cartLink = '.shopping_cart_link';
  private readonly menuButton = '#react-burger-menu-btn';
  private readonly sortDropdown = '.product_sort_container';

  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to the inventory page (requires login first)
   */
  async navigate(): Promise<void> {
    try {
      await this.page.goto(`${this.baseUrl}/inventory.html`);
      await this.waitForPageLoad();
    } catch (error) {
      await this.handleError(error as Error, 'navigate-to-inventory');
    }
  }

  /**
   * Check if the inventory page is loaded
   * @returns Promise<boolean> - true if inventory page is loaded
   */
  async isLoaded(): Promise<boolean> {
    try {
      const isContainerVisible = await this.isElementVisible(this.inventoryContainer);
      const isListVisible = await this.isElementVisible(this.inventoryList);
      
      return isContainerVisible && isListVisible;
    } catch (error) {
      console.error('Error checking if inventory page is loaded:', error);
      return false;
    }
  }

  /**
   * Get all product names on the page
   * @returns Promise<string[]> - Array of product names
   */
  async getProductNames(): Promise<string[]> {
    try {
      await this.waitForElement(this.productNames);
      return await this.page.locator(this.productNames).allTextContents();
    } catch (error) {
      console.error('Error getting product names:', error);
      return [];
    }
  }

  /**
   * Get all product prices on the page
   * @returns Promise<string[]> - Array of product prices
   */
  async getProductPrices(): Promise<string[]> {
    try {
      await this.waitForElement(this.productPrices);
      return await this.page.locator(this.productPrices).allTextContents();
    } catch (error) {
      console.error('Error getting product prices:', error);
      return [];
    }
  }

  /**
   * Add a product to cart by name
   * @param productName - Name of the product to add to cart
   */
  async addProductToCart(productName: string): Promise<void> {
    try {
      // Find the product by name and click its add to cart button
      const productLocator = this.page.locator(this.inventoryItems)
        .filter({ hasText: productName });
      
      const addToCartButton = productLocator.locator(this.addToCartButtons);
      await addToCartButton.click();
      
      // Wait a moment for the cart to update
      await this.page.waitForTimeout(500);
    } catch (error) {
      await this.handleError(error as Error, `add-product-to-cart-${productName}`);
    }
  }

  /**
   * Get the current cart item count
   * @returns Promise<number> - Number of items in cart
   */
  async getCartItemCount(): Promise<number> {
    try {
      if (await this.isElementVisible(this.cartBadge)) {
        const badgeText = await this.getText(this.cartBadge);
        return parseInt(badgeText) || 0;
      }
      return 0;
    } catch (error) {
      console.error('Error getting cart item count:', error);
      return 0;
    }
  }

  /**
   * Click on the cart to navigate to cart page
   */
  async goToCart(): Promise<void> {
    try {
      await this.clickElement(this.cartLink);
      await this.waitForPageLoad();
    } catch (error) {
      await this.handleError(error as Error, 'go-to-cart');
    }
  }

  /**
   * Sort products by the given option
   * @param sortOption - Sort option (e.g., 'az', 'za', 'lohi', 'hilo')
   */
  async sortProducts(sortOption: string): Promise<void> {
    try {
      await this.page.selectOption(this.sortDropdown, sortOption);
      await this.page.waitForTimeout(1000); // Wait for sorting to complete
    } catch (error) {
      await this.handleError(error as Error, `sort-products-${sortOption}`);
    }
  }

  /**
   * Check if a specific product is visible on the page
   * @param productName - Name of the product to check
   * @returns Promise<boolean> - true if product is visible
   */
  async isProductVisible(productName: string): Promise<boolean> {
    try {
      const productLocator = this.page.locator(this.inventoryItems)
        .filter({ hasText: productName });
      return await productLocator.isVisible();
    } catch (error) {
      console.error(`Error checking if product ${productName} is visible:`, error);
      return false;
    }
  }

  /**
   * Get the number of products displayed on the page
   * @returns Promise<number> - Number of products displayed
   */
  async getProductCount(): Promise<number> {
    try {
      return await this.page.locator(this.inventoryItems).count();
    } catch (error) {
      console.error('Error getting product count:', error);
      return 0;
    }
  }

  /**
   * Check if images are loading correctly (for problem_user testing)
   * @returns Promise<boolean> - true if all images are loaded correctly
   */
  async areImagesLoadedCorrectly(): Promise<boolean> {
    try {
      const images = this.page.locator('.inventory_item_img img');
      const imageCount = await images.count();
      
      if (imageCount === 0) return false;
      
      // Check each image
      for (let i = 0; i < imageCount; i++) {
        const image = images.nth(i);
        const src = await image.getAttribute('src');
        const naturalWidth = await image.evaluate((img: any) => img.naturalWidth);
        
        // Check if image has valid src and loaded properly
        if (!src || naturalWidth === 0) {
          return false;
        }
      }
      
      return true;
    } catch (error) {
      console.error('Error checking if images are loaded correctly:', error);
      return false;
    }
  }

  /**
   * Check if there are any broken images (for problem_user testing)
   * @returns Promise<string[]> - Array of broken image sources
   */
  async getBrokenImages(): Promise<string[]> {
    try {
      const brokenImages: string[] = [];
      const images = this.page.locator('.inventory_item_img img');
      const imageCount = await images.count();
      
      for (let i = 0; i < imageCount; i++) {
        const image = images.nth(i);
        const src = await image.getAttribute('src');
        const naturalWidth = await image.evaluate((img: any) => img.naturalWidth);
        
        if (src && naturalWidth === 0) {
          brokenImages.push(src);
        }
      }
      
      return brokenImages;
    } catch (error) {
      console.error('Error checking for broken images:', error);
      return [];
    }
  }

  /**
   * Open the hamburger menu
   */
  async openMenu(): Promise<void> {
    try {
      await this.clickElement(this.menuButton);
      await this.page.waitForSelector('.bm-menu', { state: 'visible' });
    } catch (error) {
      await this.handleError(error as Error, 'open-menu');
    }
  }

  /**
   * Logout from the menu
   */
  async logout(): Promise<void> {
    try {
      await this.openMenu();
      await this.clickElement('#logout_sidebar_link');
      await this.waitForPageLoad();
    } catch (error) {
      await this.handleError(error as Error, 'logout');
    }
  }
}