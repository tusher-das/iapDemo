/**
 * iapService.js
 *
 * This service manages all In-App Purchase operations for both iOS and Android.
 * It provides functions to:
 * - Initialize IAP connection
 * - Fetch available products
 * - Request purchases
 * - Restore previous purchases
 * - Handle purchase updates and errors
 * - Clean up connections
 */

import * as RNIap from 'react-native-iap';
import {Platform, Alert} from 'react-native';

/**
 * Product SKUs/IDs for testing
 * IMPORTANT: Replace these with your actual product IDs from App Store Connect (iOS)
 * and Google Play Console (Android)
 */
const itemSkus = Platform.select({
  ios: [
    'com.iapDemo.consumable1', // Example: consumable product
    'com.iapDemo.nonconsumable1', // Example: non-consumable product
  ],
  android: [
    'android.test.purchased', // Google test product (always successful)
    'com.iapDemo.consumable1',
    'com.iapDemo.nonconsumable1',
  ],
});

// Store purchase update listener subscription
let purchaseUpdateSubscription = null;
let purchaseErrorSubscription = null;

/**
 * Initialize the IAP connection
 * This must be called before any other IAP operations
 *
 * @returns {Promise<boolean>} - Returns true if connection successful
 */
export const initConnection = async () => {
  try {
    console.log('[IAP Service] Initializing IAP connection...');
    const result = await RNIap.initConnection();
    console.log('[IAP Service] IAP connection initialized:', result);

    // Clear any pending Android transactions (recommended)
    if (Platform.OS === 'android') {
      await RNIap.flushFailedPurchasesCachedAsPendingAndroid();
      console.log('[IAP Service] Flushed pending Android purchases');
    }

    return true;
  } catch (err) {
    console.error('[IAP Service] Error initializing connection:', err);

    // Check if it's the common "Billing is unavailable" error
    if (err.message && err.message.includes('Billing is unavailable')) {
      console.log('[IAP Service] DEVELOPMENT MODE INFO:');
      console.log(
        '[IAP Service] - This error is normal in Android emulator/development',
      );
      console.log('[IAP Service] - Google Play Billing requires:');
      console.log(
        '[IAP Service]   1. A device/emulator with Google Play Services',
      );
      console.log(
        '[IAP Service]   2. A signed release build uploaded to Play Console (for production)',
      );
      console.log(
        '[IAP Service]   3. OR use a real device with Play Store installed',
      );
      console.log(
        '[IAP Service] - For now, the app will continue in demo mode',
      );

      Alert.alert(
        'Development Mode',
        'Google Play Billing is not available in this environment.\n\n' +
          'This is normal for:\n' +
          '• Emulators without Play Services\n' +
          '• Development builds\n\n' +
          'To test IAP properly:\n' +
          '• Use a real Android device, OR\n' +
          '• Use an emulator with Google Play, OR\n' +
          '• Upload a release build to Play Console\n\n' +
          'The app will continue in demo mode.',
        [{text: 'OK'}],
      );
    } else {
      Alert.alert(
        'Connection Error',
        'Failed to connect to app store: ' + err.message,
        [{text: 'OK'}],
      );
    }

    return false;
  }
};
/**
 * Fetch available products from the store
 *
 * @returns {Promise<Array>} - Array of product objects
 */
export const getProducts = async () => {
  try {
    console.log('[IAP Service] Fetching products with SKUs:', itemSkus);
    const products = await RNIap.getProducts({skus: itemSkus});
    console.log('[IAP Service] Products fetched successfully:', products);
    return products;
  } catch (err) {
    console.error('[IAP Service] Error fetching products:', err);
    Alert.alert('Products Error', 'Failed to load products: ' + err.message);
    return [];
  }
};

/**
 * Request a purchase for a specific product
 *
 * @param {string} sku - The product SKU/ID to purchase
 * @returns {Promise<Object|null>} - Purchase object or null if failed
 */
export const requestPurchase = async sku => {
  try {
    console.log('[IAP Service] Requesting purchase for SKU:', sku);

    // Request purchase based on platform
    const purchase = await RNIap.requestPurchase({sku});

    console.log('[IAP Service] Purchase requested successfully:', purchase);
    return purchase;
  } catch (err) {
    console.error('[IAP Service] Error requesting purchase:', err);

    // Handle user cancellation gracefully
    if (err.code === 'E_USER_CANCELLED') {
      console.log('[IAP Service] User cancelled the purchase');
      return null;
    }

    Alert.alert('Purchase Error', 'Failed to process purchase: ' + err.message);
    return null;
  }
};

/**
 * Restore previous purchases (mainly for iOS non-consumables and subscriptions)
 *
 * @returns {Promise<Array>} - Array of restored purchase objects
 */
export const restorePurchases = async () => {
  try {
    console.log('[IAP Service] Restoring purchases...');
    const purchases = await RNIap.getAvailablePurchases();
    console.log('[IAP Service] Available purchases:', purchases);

    if (purchases && purchases.length > 0) {
      Alert.alert(
        'Restore Successful',
        `Successfully restored ${purchases.length} purchase(s)`,
      );
    } else {
      Alert.alert('No Purchases', 'No previous purchases found to restore');
    }

    return purchases;
  } catch (err) {
    console.error('[IAP Service] Error restoring purchases:', err);
    Alert.alert('Restore Error', 'Failed to restore purchases: ' + err.message);
    return [];
  }
};

/**
 * Acknowledge/finish a purchase transaction
 * This is important to complete the purchase flow
 *
 * @param {Object} purchase - The purchase object to finish
 */
export const finishTransaction = async purchase => {
  try {
    console.log('[IAP Service] Finishing transaction:', purchase);
    await RNIap.finishTransaction({purchase, isConsumable: true});
    console.log('[IAP Service] Transaction finished successfully');
  } catch (err) {
    console.error('[IAP Service] Error finishing transaction:', err);
  }
};

/**
 * Set up purchase update listener
 * This listener is triggered when a purchase is completed or updated
 *
 * @param {Function} callback - Callback function to handle purchase updates
 */
export const setupPurchaseUpdateListener = callback => {
  console.log('[IAP Service] Setting up purchase update listener');

  purchaseUpdateSubscription = RNIap.purchaseUpdatedListener(purchase => {
    console.log('[IAP Service] Purchase update received:', purchase);

    const receipt = purchase.transactionReceipt;
    if (receipt) {
      // Purchase successful - you can verify the receipt with your backend here
      console.log('[IAP Service] Purchase successful, receipt:', receipt);

      // Finish the transaction
      finishTransaction(purchase);

      // Call the callback with purchase data
      if (callback) {
        callback(purchase, null);
      }

      Alert.alert(
        'Purchase Successful!',
        `Product: ${purchase.productId}\nTransaction ID: ${purchase.transactionId}`,
      );
    }
  });
};

/**
 * Set up purchase error listener
 * This listener is triggered when a purchase fails
 *
 * @param {Function} callback - Callback function to handle purchase errors
 */
export const setupPurchaseErrorListener = callback => {
  console.log('[IAP Service] Setting up purchase error listener');

  purchaseErrorSubscription = RNIap.purchaseErrorListener(error => {
    console.error('[IAP Service] Purchase error received:', error);

    // Handle user cancellation gracefully (don't show error alert)
    if (error.code === 'E_USER_CANCELLED') {
      console.log('[IAP Service] User cancelled the purchase');
      return;
    }

    // Call the callback with error
    if (callback) {
      callback(null, error);
    }

    Alert.alert(
      'Purchase Failed',
      `Error: ${error.message}\nCode: ${error.code}`,
    );
  });
};

/**
 * Remove all purchase listeners
 * Important: Call this when component unmounts to prevent memory leaks
 */
export const removePurchaseListeners = () => {
  console.log('[IAP Service] Removing purchase listeners');

  if (purchaseUpdateSubscription) {
    purchaseUpdateSubscription.remove();
    purchaseUpdateSubscription = null;
  }

  if (purchaseErrorSubscription) {
    purchaseErrorSubscription.remove();
    purchaseErrorSubscription = null;
  }
};

/**
 * End the IAP connection
 * Important: Call this when cleaning up (e.g., app closing)
 */
export const endConnection = async () => {
  try {
    console.log('[IAP Service] Ending IAP connection...');
    await RNIap.endConnection();
    console.log('[IAP Service] IAP connection ended');
  } catch (err) {
    console.error('[IAP Service] Error ending connection:', err);
  }
};

/**
 * Get subscription products (if you have subscriptions)
 *
 * @param {Array} skus - Array of subscription SKUs
 * @returns {Promise<Array>} - Array of subscription objects
 */
export const getSubscriptions = async skus => {
  try {
    console.log('[IAP Service] Fetching subscriptions with SKUs:', skus);
    const subscriptions = await RNIap.getSubscriptions({skus});
    console.log(
      '[IAP Service] Subscriptions fetched successfully:',
      subscriptions,
    );
    return subscriptions;
  } catch (err) {
    console.error('[IAP Service] Error fetching subscriptions:', err);
    return [];
  }
};
