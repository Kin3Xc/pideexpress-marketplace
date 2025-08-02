import { Router } from 'express';
import {
  getSellerProfile,
  updateSellerProfile,
  getSellerAnalytics,
} from './controllers';
import {
  getSellerCategories,
  createSellerCategory,
  getSellerCategory,
  updateSellerCategory,
  deleteSellerCategory,
} from './categoryControllers';
import {
  getSellerProducts,
  createSellerProduct,
  getSellerProduct,
  updateSellerProduct,
  deleteSellerProduct,
} from './productControllers';
import {
  createProductSku,
  getProductSku,
  updateProductSku,
  deleteProductSku,
  searchProducts,
} from './skuControllers';
import {
  getInventoryMovements,
  createInventoryMovement,
  getInventoryAlerts,
  markAlertAsRead,
  getInventoryReport,
} from './inventoryControllers';
import {
  getSellerOrders,
  getSellerOrder,
  updateOrderStatus,
  getOrderNotifications,
  markNotificationAsRead,
  getSalesReport,
} from './orderControllers';

const router = Router();

// Rutas de perfil del vendedor
router.get('/profile', getSellerProfile);
router.put('/profile', updateSellerProfile);
router.get('/analytics', getSellerAnalytics);

// Rutas de categorías
router.get('/categories', getSellerCategories);
router.post('/categories', createSellerCategory);
router.get('/categories/:id', getSellerCategory);
router.put('/categories/:id', updateSellerCategory);
router.delete('/categories/:id', deleteSellerCategory);

// Rutas de productos
router.get('/products', getSellerProducts);
router.post('/products', createSellerProduct);

// Búsqueda avanzada (debe ir antes de las rutas con parámetros)
router.get('/products/search', searchProducts);

router.get('/products/:id', getSellerProduct);
router.put('/products/:id', updateSellerProduct);
router.delete('/products/:id', deleteSellerProduct);

// Rutas de SKUs
router.post('/products/:productId/skus', createProductSku);
router.get('/products/:productId/skus/:skuId', getProductSku);
router.put('/products/:productId/skus/:skuId', updateProductSku);
router.delete('/products/:productId/skus/:skuId', deleteProductSku);

// Rutas de inventario
router.get('/inventory/movements', getInventoryMovements);
router.post('/inventory/movements', createInventoryMovement);
router.get('/inventory/alerts', getInventoryAlerts);
router.put('/inventory/alerts/:id/read', markAlertAsRead);
router.get('/inventory/reports', getInventoryReport);

// Rutas de pedidos
router.get('/orders', getSellerOrders);
router.get('/orders/:id', getSellerOrder);
router.put('/orders/:id/status', updateOrderStatus);
router.get('/notifications', getOrderNotifications);
router.put('/notifications/:id/read', markNotificationAsRead);
router.get('/orders/reports/sales', getSalesReport);

export default router;
