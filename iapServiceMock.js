/**
 * iapServiceMock.js
 *
 * Mock IAP service for development/testing without Google Play Services
 * This simulates IAP functionality for UI testing and development
 */

import {Alert} from 'react-native';

// Mock products that simulate real IAP products
const mockProducts = [
  {
    productId: 'com.iapDemo.coins_100',
    title: '100 Coins (Mock)',
    description: 'Get 100 coins for your account',
    price: '$0.99',
    localizedPrice: '$0.99',
    currency: 'USD',
    type: 'inapp',
  },
  {
    productId: 'com.iapDemo.coins_500',
    title: '500 Coins (Mock)',
    description: 'Get 500 coins - Best Value!',
    price: '$3.99',
    localizedPrice: '$3.99',
    currency: 'USD',
    type: 'inapp',
  },
  {
    productId: 'com.iapDemo.premium',
    title: 'Premium Upgrade (Mock)',
    description: 'Unlock all premium features',
    price: '$9.99',
    localizedPrice: '$9.99',
    currency: 'USD',
    type: 'inapp',
  },
  {
    productId: 'com.iapDemo.noads',
    title: 'Remove Ads (Mock)',
    description: 'Remove all advertisements',
    price: '$2.99',
    localizedPrice: '$2.99',
    currency: 'USD',
    type: 'inapp',
  },
];

// Simulate delay to mimic network requests
const simulateDelay = (ms = 1000) =>
  new Promise(resolve => setTimeout(resolve, ms));

// Store for mock purchases
let mockPurchaseHistory = [];

/**
 * Initialize the mock IAP connection
 */
export const initConnection = async () => {
  try {
    console.log('[Mock IAP Service] Initializing mock IAP connection...');
    await simulateDelay(500);
    console.log(
      '[Mock IAP Service] Mock IAP connection initialized successfully',
    );

    Alert.alert(
      '🎭 Demo Mode Active',
      'Running in MOCK mode for testing without Google Play.\n\n' +
        'All purchases are simulated. No real money will be charged.\n\n' +
        'This is perfect for:\n' +
        '• UI/UX testing\n' +
        '• Feature development\n' +
        '• Demo presentations',
      [{text: 'Got it!'}],
    );

    return true;
  } catch (err) {
    console.error('[Mock IAP Service] Error initializing connection:', err);
    return false;
  }
};

/**
 * Fetch mock products
 */
export const getProducts = async () => {
  try {
    console.log('[Mock IAP Service] Fetching mock products...');
    await simulateDelay(800);
    console.log('[Mock IAP Service] Mock products fetched:', mockProducts);
    return mockProducts;
  } catch (err) {
    console.error('[Mock IAP Service] Error fetching products:', err);
    return [];
  }
};

/**
 * Request a mock purchase
 */
export const requestPurchase = async sku => {
  try {
    console.log('[Mock IAP Service] Requesting mock purchase for SKU:', sku);

    // Find the product
    const product = mockProducts.find(p => p.productId === sku);
    if (!product) {
      throw new Error('Product not found');
    }

    // Simulate payment dialog
    await simulateDelay(500);

    return new Promise((resolve, reject) => {
      Alert.alert(
        '💳 Mock Purchase',
        `Purchase: ${product.title}\nPrice: ${product.localizedPrice}\n\n` +
          'This is a simulated purchase in demo mode.',
        [
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => {
              console.log('[Mock IAP Service] User cancelled the purchase');
              reject({code: 'E_USER_CANCELLED'});
            },
          },
          {
            text: 'Buy (Mock)',
            onPress: async () => {
              console.log('[Mock IAP Service] User confirmed mock purchase');
              await simulateDelay(1000);

              const mockPurchase = {
                productId: sku,
                transactionId: `mock_txn_${Date.now()}`,
                transactionDate: Date.now(),
                transactionReceipt: `mock_receipt_${Date.now()}`,
                purchaseToken: `mock_token_${Date.now()}`,
              };

              // Add to history
              mockPurchaseHistory.push(mockPurchase);

              console.log(
                '[Mock IAP Service] Mock purchase successful:',
                mockPurchase,
              );

              // Trigger success callback
              setTimeout(() => {
                if (global.mockPurchaseUpdateCallback) {
                  global.mockPurchaseUpdateCallback(mockPurchase, null);
                }
              }, 100);

              resolve(mockPurchase);
            },
          },
        ],
      );
    });
  } catch (err) {
    console.error('[Mock IAP Service] Error requesting purchase:', err);

    if (err.code === 'E_USER_CANCELLED') {
      return null;
    }

    if (global.mockPurchaseErrorCallback) {
      global.mockPurchaseErrorCallback(null, err);
    }

    return null;
  }
};

/**
 * Restore mock purchases
 */
export const restorePurchases = async () => {
  try {
    console.log('[Mock IAP Service] Restoring mock purchases...');
    await simulateDelay(1000);

    console.log(
      '[Mock IAP Service] Mock purchases restored:',
      mockPurchaseHistory,
    );

    if (mockPurchaseHistory.length > 0) {
      Alert.alert(
        'Restore Successful (Mock)',
        `Restored ${mockPurchaseHistory.length} mock purchase(s):\n\n` +
          mockPurchaseHistory.map(p => `• ${p.productId}`).join('\n'),
      );
    } else {
      Alert.alert(
        'No Purchases (Mock)',
        'No previous mock purchases found to restore',
      );
    }

    return mockPurchaseHistory;
  } catch (err) {
    console.error('[Mock IAP Service] Error restoring purchases:', err);
    return [];
  }
};

/**
 * Finish mock transaction
 */
export const finishTransaction = async purchase => {
  try {
    console.log('[Mock IAP Service] Finishing mock transaction:', purchase);
    await simulateDelay(300);
    console.log('[Mock IAP Service] Mock transaction finished successfully');
  } catch (err) {
    console.error('[Mock IAP Service] Error finishing transaction:', err);
  }
};

/**
 * Set up mock purchase update listener
 */
export const setupPurchaseUpdateListener = callback => {
  console.log('[Mock IAP Service] Setting up mock purchase update listener');
  global.mockPurchaseUpdateCallback = callback;
};

/**
 * Set up mock purchase error listener
 */
export const setupPurchaseErrorListener = callback => {
  console.log('[Mock IAP Service] Setting up mock purchase error listener');
  global.mockPurchaseErrorCallback = callback;
};

/**
 * Remove mock purchase listeners
 */
export const removePurchaseListeners = () => {
  console.log('[Mock IAP Service] Removing mock purchase listeners');
  global.mockPurchaseUpdateCallback = null;
  global.mockPurchaseErrorCallback = null;
};

/**
 * End mock connection
 */
export const endConnection = async () => {
  try {
    console.log('[Mock IAP Service] Ending mock IAP connection...');
    await simulateDelay(200);
    console.log('[Mock IAP Service] Mock IAP connection ended');
  } catch (err) {
    console.error('[Mock IAP Service] Error ending connection:', err);
  }
};

/**
 * Clear mock purchase history (for testing)
 */
export const clearMockPurchases = () => {
  console.log('[Mock IAP Service] Clearing mock purchase history');
  mockPurchaseHistory = [];
  Alert.alert('Mock Data Cleared', 'All mock purchases have been cleared');
};
