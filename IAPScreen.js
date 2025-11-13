/**
 * IAPScreen.js
 *
 * This component provides a user interface for testing In-App Purchases.
 * It displays:
 * - A list of available products with prices
 * - Buy buttons for each product
 * - A Restore Purchases button
 * - Loading states and purchase status
 */

import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Platform,
} from 'react-native';
import * as IAPService from './iapService';
import * as IAPServiceMock from './iapServiceMock';

// Flag to track which service to use
let useMockService = false;

const IAPScreen = () => {
  // State management
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [isMockMode, setIsMockMode] = useState(false);

  /**
   * Initialize IAP on component mount
   * Sets up connection, fetches products, and configures listeners
   */
  useEffect(() => {
    console.log('[IAPScreen] Component mounted - initializing IAP');

    const initIAP = async () => {
      try {
        setLoading(true);

        // Step 1: Try to initialize real IAP connection
        const connected = await IAPService.initConnection();

        if (!connected) {
          console.log('[IAPScreen] Real IAP failed, switching to MOCK mode');
          useMockService = true;
          setIsMockMode(true);

          // Initialize mock service
          const mockConnected = await IAPServiceMock.initConnection();

          if (!mockConnected) {
            console.error('[IAPScreen] Failed to initialize even mock IAP');
            setLoading(false);
            return;
          }

          // Set up mock listeners
          IAPServiceMock.setupPurchaseUpdateListener(handlePurchaseUpdate);
          IAPServiceMock.setupPurchaseErrorListener(handlePurchaseError);

          // Fetch mock products
          const mockProducts = await IAPServiceMock.getProducts();
          console.log('[IAPScreen] Mock products loaded:', mockProducts);
          setProducts(mockProducts);
        } else {
          // Real IAP connected successfully
          useMockService = false;
          setIsMockMode(false);

          // Set up real purchase listeners
          IAPService.setupPurchaseUpdateListener(handlePurchaseUpdate);
          IAPService.setupPurchaseErrorListener(handlePurchaseError);

          // Fetch real products
          const availableProducts = await IAPService.getProducts();
          console.log('[IAPScreen] Real products loaded:', availableProducts);
          setProducts(availableProducts);
        }

        setLoading(false);
      } catch (error) {
        console.error('[IAPScreen] Error initializing IAP:', error);
        setLoading(false);
      }
    };

    initIAP();

    // Cleanup on component unmount
    return () => {
      console.log('[IAPScreen] Component unmounting - cleaning up');
      if (useMockService) {
        IAPServiceMock.removePurchaseListeners();
        IAPServiceMock.endConnection();
      } else {
        IAPService.removePurchaseListeners();
        IAPService.endConnection();
      }
    };
  }, []);

  /**
   * Handle purchase update events
   * Called when a purchase is successfully completed
   */
  const handlePurchaseUpdate = (purchase, error) => {
    if (error) {
      console.error('[IAPScreen] Purchase update error:', error);
      setPurchasing(false);
      return;
    }

    console.log('[IAPScreen] Purchase update success:', purchase);
    setPurchasing(false);

    // Here you can:
    // 1. Verify the receipt with your backend server
    // 2. Grant the user access to the purchased content
    // 3. Update your app's state/database
  };

  /**
   * Handle purchase error events
   * Called when a purchase fails
   */
  const handlePurchaseError = (purchase, error) => {
    console.error('[IAPScreen] Purchase error:', error);
    setPurchasing(false);
  };

  /**
   * Handle Buy button press
   * Initiates the purchase flow for the selected product
   */
  const handleBuyProduct = async productId => {
    try {
      console.log('[IAPScreen] Buy button pressed for product:', productId);
      setPurchasing(true);

      const Service = useMockService ? IAPServiceMock : IAPService;
      const purchase = await Service.requestPurchase(productId);

      if (!purchase) {
        console.log('[IAPScreen] Purchase was cancelled or failed');
        setPurchasing(false);
      }

      // Note: setPurchasing(false) will be called in handlePurchaseUpdate or handlePurchaseError
    } catch (error) {
      console.error('[IAPScreen] Error buying product:', error);
      setPurchasing(false);
    }
  };

  /**
   * Handle Restore Purchases button press
   * Restores previous purchases (mainly for iOS)
   */
  const handleRestorePurchases = async () => {
    try {
      console.log('[IAPScreen] Restore purchases button pressed');
      setRestoring(true);

      const Service = useMockService ? IAPServiceMock : IAPService;
      const restoredPurchases = await Service.restorePurchases();
      console.log('[IAPScreen] Restored purchases:', restoredPurchases);

      setRestoring(false);

      // Here you can:
      // 1. Verify the restored receipts with your backend
      // 2. Re-grant access to previously purchased content
    } catch (error) {
      console.error('[IAPScreen] Error restoring purchases:', error);
      setRestoring(false);
    }
  };

  /**
   * Render a single product item in the list
   */
  const renderProductItem = ({item}) => {
    return (
      <View style={styles.productCard}>
        <View style={styles.productInfo}>
          <Text style={styles.productTitle}>
            {item.title || item.productId}
          </Text>
          <Text style={styles.productDescription}>
            {item.description || 'No description available'}
          </Text>
          <Text style={styles.productPrice}>
            {item.localizedPrice || item.price || 'Price not available'}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.buyButton, purchasing && styles.buyButtonDisabled]}
          onPress={() => handleBuyProduct(item.productId)}
          disabled={purchasing}>
          <Text style={styles.buyButtonText}>
            {purchasing ? 'Processing...' : 'Buy'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  /**
   * Render loading state
   */
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading products...</Text>
        </View>
      </SafeAreaView>
    );
  }

  /**
   * Main render
   */
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>In-App Purchases Demo</Text>
        <Text style={styles.headerSubtitle}>
          Platform: {Platform.OS === 'ios' ? 'iOS' : 'Android'}
          {isMockMode && ' • 🎭 MOCK MODE'}
        </Text>
      </View>

      {products.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No products available</Text>
          <Text style={styles.emptySubtext}>
            {Platform.OS === 'android'
              ? 'Running in development mode\n\n' +
                'Google Play Billing requires:\n' +
                '• Real device with Play Store, OR\n' +
                '• Emulator with Google Play Services, OR\n' +
                '• Release build uploaded to Play Console\n\n' +
                'Check the console for detailed logs'
              : 'Make sure products are configured in\nApp Store Connect'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={products}
          renderItem={renderProductItem}
          keyExtractor={item => item.productId}
          contentContainerStyle={styles.listContainer}
        />
      )}

      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.restoreButton,
            restoring && styles.restoreButtonDisabled,
          ]}
          onPress={handleRestorePurchases}
          disabled={restoring}>
          <Text style={styles.restoreButtonText}>
            {restoring ? 'Restoring...' : 'Restore Purchases'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

/**
 * Styles for the IAPScreen component
 */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  header: {
    backgroundColor: '#007AFF',
    padding: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#FFFFFF',
    marginTop: 4,
    opacity: 0.9,
  },
  listContainer: {
    padding: 16,
  },
  productCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  productInfo: {
    flex: 1,
    marginRight: 12,
  },
  productTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  productDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  buyButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  buyButtonDisabled: {
    backgroundColor: '#CCCCCC',
  },
  buyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  restoreButton: {
    backgroundColor: '#34C759',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  restoreButtonDisabled: {
    backgroundColor: '#CCCCCC',
  },
  restoreButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default IAPScreen;
