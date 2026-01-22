import { 
  User, 
  UserCredentials, 
  UserType, 
  InvalidCredentials, 
  Product, 
  CheckoutInfo 
} from './types';

/**
 * Manages test data for the automation framework
 * Provides static methods to access user credentials, product data, and checkout information
 */
export class TestDataManager {
  
  /**
   * Get all user credentials for testing (including locked out user)
   * @returns Array of UserCredentials
   */
  static getUsers(): UserCredentials[] {
    return [
      {
        username: 'standard_user',
        password: 'secret_sauce',
        userType: UserType.STANDARD
      },
      {
        username: 'locked_out_user',
        password: 'secret_sauce',
        userType: UserType.LOCKED_OUT
      },
      {
        username: 'problem_user',
        password: 'secret_sauce',
        userType: UserType.PROBLEM
      },
      {
        username: 'performance_glitch_user',
        password: 'secret_sauce',
        userType: UserType.PERFORMANCE_GLITCH
      }
    ];
  }

  /**
   * Get detailed user information including expected behaviors
   * @returns Array of User objects with behavior expectations
   */
  static getDetailedUsers(): User[] {
    return [
      {
        username: 'standard_user',
        password: 'secret_sauce',
        userType: UserType.STANDARD,
        expectedBehavior: {
          canLogin: true,
          hasPerformanceIssues: false,
          hasUIProblems: false,
          isLocked: false
        }
      },
      {
        username: 'locked_out_user',
        password: 'secret_sauce',
        userType: UserType.LOCKED_OUT,
        expectedBehavior: {
          canLogin: false,
          hasPerformanceIssues: false,
          hasUIProblems: false,
          isLocked: true
        }
      },
      {
        username: 'problem_user',
        password: 'secret_sauce',
        userType: UserType.PROBLEM,
        expectedBehavior: {
          canLogin: true,
          hasPerformanceIssues: false,
          hasUIProblems: true,
          isLocked: false
        }
      },
      {
        username: 'performance_glitch_user',
        password: 'secret_sauce',
        userType: UserType.PERFORMANCE_GLITCH,
        expectedBehavior: {
          canLogin: true,
          hasPerformanceIssues: true,
          hasUIProblems: false,
          isLocked: false
        }
      }
    ];
  }

  /**
   * Get valid users that can successfully log in
   * @returns Array of UserCredentials for users that can log in
   */
  static getValidUsers(): UserCredentials[] {
    return this.getUsers().filter(user => 
      user.userType !== UserType.LOCKED_OUT
    );
  }

  /**
   * Get a specific user by type
   * @param userType - The type of user to retrieve
   * @returns UserCredentials or undefined if not found
   */
  static getUserByType(userType: UserType): UserCredentials | undefined {
    return this.getUsers().find(user => user.userType === userType);
  }

  /**
   * Get standard user credentials (most commonly used for testing)
   * @returns UserCredentials for standard user
   */
  static getStandardUser(): UserCredentials {
    const user = this.getUserByType(UserType.STANDARD);
    if (!user) {
      throw new Error('Standard user not found in test data');
    }
    return user;
  }

  /**
   * Get locked out user credentials (for negative testing)
   * @returns UserCredentials for locked out user
   */
  static getLockedOutUser(): UserCredentials {
    const user = this.getUserByType(UserType.LOCKED_OUT);
    if (!user) {
      throw new Error('Locked out user not found in test data');
    }
    return user;
  }

  /**
   * Get invalid credentials for negative testing
   * @returns Array of InvalidCredentials
   */
  static getInvalidCredentials(): InvalidCredentials[] {
    return [
      {
        username: 'invalid_user',
        password: 'secret_sauce',
        expectedError: 'Username and password do not match any user in this service'
      },
      {
        username: 'standard_user',
        password: 'wrong_password',
        expectedError: 'Username and password do not match any user in this service'
      },
      {
        username: '',
        password: 'secret_sauce',
        expectedError: 'Username is required'
      },
      {
        username: 'standard_user',
        password: '',
        expectedError: 'Password is required'
      },
      {
        username: '',
        password: '',
        expectedError: 'Username is required'
      },
      {
        username: 'locked_out_user',
        password: 'secret_sauce',
        expectedError: 'Sorry, this user has been locked out.'
      }
    ];
  }

  /**
   * Get product data for testing
   * @returns Array of Product objects
   */
  static getProducts(): Product[] {
    return [
      {
        id: 'sauce-labs-backpack',
        name: 'Sauce Labs Backpack',
        description: 'carry.allTheThings() with the sleek, streamlined Sly Pack that melds uncompromising style with unequaled laptop and tablet protection.',
        price: 29.99,
        imageSrc: '/static/media/sauce-backpack-1200x1500.0a0b85a3.jpg'
      },
      {
        id: 'sauce-labs-bike-light',
        name: 'Sauce Labs Bike Light',
        description: 'A red light isn\'t the desired state in testing but it sure helps when riding your bike at night. Water-resistant with 3 lighting modes, 1 AAA battery included.',
        price: 9.99,
        imageSrc: '/static/media/bike-light-1200x1500.37c843b0.jpg'
      },
      {
        id: 'sauce-labs-bolt-t-shirt',
        name: 'Sauce Labs Bolt T-Shirt',
        description: 'Get your testing superhero on with the Sauce Labs bolt T-shirt. From American Apparel, 100% ringspun combed cotton, heather gray with red bolt.',
        price: 15.99,
        imageSrc: '/static/media/bolt-shirt-1200x1500.c2599ac5.jpg'
      },
      {
        id: 'sauce-labs-fleece-jacket',
        name: 'Sauce Labs Fleece Jacket',
        description: 'It\'s not every day that you come across a midweight quarter-zip fleece jacket capable of handling everything from a relaxing day outdoors to a busy day at the office.',
        price: 49.99,
        imageSrc: '/static/media/sauce-pullover-1200x1500.51d7ffaf.jpg'
      },
      {
        id: 'sauce-labs-onesie',
        name: 'Sauce Labs Onesie',
        description: 'Rib snap infant onesie for the junior automation engineer in development. Reinforced 3-snap bottom closure, two-needle hemmed sleeved and bottom won\'t unravel.',
        price: 7.99,
        imageSrc: '/static/media/red-onesie-1200x1500.2ec615b2.jpg'
      },
      {
        id: 'test-allthethings-t-shirt-red',
        name: 'Test.allTheThings() T-Shirt (Red)',
        description: 'This classic Sauce Labs t-shirt is perfect to wear when cozying up to your keyboard to automate a few tests. Super-soft and comfy ringspun combed cotton blend slim fit you\'ll love what you\'re wearing.',
        price: 15.99,
        imageSrc: '/static/media/red-tatt-1200x1500.30dadef4.jpg'
      }
    ];
  }

  /**
   * Get a random product for testing
   * @returns A random Product object
   */
  static getRandomProduct(): Product {
    const products = this.getProducts();
    const randomIndex = Math.floor(Math.random() * products.length);
    return products[randomIndex];
  }

  /**
   * Get multiple random products
   * @param count - Number of products to return
   * @returns Array of random Product objects
   */
  static getRandomProducts(count: number): Product[] {
    const products = this.getProducts();
    const shuffled = [...products].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, Math.min(count, products.length));
  }

  /**
   * Get product by ID
   * @param id - Product ID to search for
   * @returns Product object or undefined if not found
   */
  static getProductById(id: string): Product | undefined {
    return this.getProducts().find(product => product.id === id);
  }

  /**
   * Get checkout information for testing
   * @returns CheckoutInfo object with valid data
   */
  static getCheckoutInfo(): CheckoutInfo {
    return {
      firstName: 'John',
      lastName: 'Doe',
      postalCode: '12345'
    };
  }

  /**
   * Get random checkout information
   * @returns CheckoutInfo object with randomized data
   */
  static getRandomCheckoutInfo(): CheckoutInfo {
    const firstNames = ['John', 'Jane', 'Mike', 'Sarah', 'David', 'Lisa'];
    const lastNames = ['Doe', 'Smith', 'Johnson', 'Brown', 'Davis', 'Wilson'];
    const postalCodes = ['12345', '67890', '54321', '98765', '11111', '22222'];

    return {
      firstName: firstNames[Math.floor(Math.random() * firstNames.length)],
      lastName: lastNames[Math.floor(Math.random() * lastNames.length)],
      postalCode: postalCodes[Math.floor(Math.random() * postalCodes.length)]
    };
  }

  /**
   * Get invalid checkout information for negative testing
   * @returns Array of CheckoutInfo objects with invalid data
   */
  static getInvalidCheckoutInfo(): Array<{info: Partial<CheckoutInfo>, expectedError: string}> {
    return [
      {
        info: { firstName: '', lastName: 'Doe', postalCode: '12345' },
        expectedError: 'Error: First Name is required'
      },
      {
        info: { firstName: 'John', lastName: '', postalCode: '12345' },
        expectedError: 'Error: Last Name is required'
      },
      {
        info: { firstName: 'John', lastName: 'Doe', postalCode: '' },
        expectedError: 'Error: Postal Code is required'
      },
      {
        info: { firstName: '', lastName: '', postalCode: '' },
        expectedError: 'Error: First Name is required'
      }
    ];
  }

  /**
   * Calculate expected tax for given subtotal (8.25% tax rate used by SauceDemo)
   * @param subtotal - Subtotal amount
   * @returns Calculated tax amount
   */
  static calculateTax(subtotal: number): number {
    const taxRate = 0.08; // 8% tax rate used by SauceDemo
    return Math.round(subtotal * taxRate * 100) / 100;
  }

  /**
   * Calculate expected total (subtotal + tax)
   * @param subtotal - Subtotal amount
   * @returns Total amount including tax
   */
  static calculateTotal(subtotal: number): number {
    const tax = this.calculateTax(subtotal);
    return Math.round((subtotal + tax) * 100) / 100;
  }
}