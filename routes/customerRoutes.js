// backend/routes/customerRoutes.js

const express = require("express");
const router = express.Router();
const { auth } = require("../middleware/auth");

// Import controllers
const ProductController = require("../controllers/ProductController");
const CustomerProductController = require('../controllers/customer/CustomerProductController');
const customerController = require("../controllers/customer/customerAuthController");
const CustomerCartController = require("../controllers/customer/CustomerCartController");
const CustomerWishlistController = require("../controllers/customer/CustomerWishlistController");
const CustomerOrderController = require("../controllers/customer/CustomerOrderController"); // ✅ ADD THIS
const paymentController = require("../controllers/paymentController");

// ============================================
// AUTH ROUTES
// ============================================
router.post("/register", customerController.register);
router.post("/login", customerController.login);
router.get("/profile", auth, customerController.getProfile);
router.put("/profile", auth, customerController.updateProfile);

// ============================================
// PRODUCT ROUTES
// ============================================
router.get('/products/category/:id', CustomerProductController.getProductsByCategory);
router.get('/products', CustomerProductController.getAllProductsWithCategories);
router.get('/products/:id', ProductController.getProductById);
router.get('/search', ProductController.searchProducts);

// ============================================
// CUSTOMER FEATURES
// ============================================
router.get('/categories', CustomerProductController.getAllCategories);
router.get('/brands', CustomerProductController.getAllBrands);
router.get('/bestsellers', CustomerProductController.getBestSellers);

// ============================================
// CART ROUTES
// ============================================
router.get("/cart/count", auth, CustomerCartController.getCartCount);
router.get("/cart", auth, CustomerCartController.getCart);
router.post("/cart/add", auth, CustomerCartController.addToCart);
router.put("/cart/item/:item_id", auth, CustomerCartController.updateCartItem);
router.delete("/cart/item/:item_id", auth, CustomerCartController.removeFromCart);

// ============================================
// ✅ ORDER ROUTES - ADD THESE
// ============================================
router.post("/orders", auth, CustomerOrderController.createOrder);
router.get("/orders", auth, CustomerOrderController.getOrders);
router.get("/orders/:id", auth, CustomerOrderController.getOrderById);

// ============================================
// ✅ PAYMENT ROUTES - ADD THESE
// ============================================
router.get("/payments", auth, paymentController.getCustomerPayments);
router.get("/payment/methods", paymentController.getPaymentMethods); // For checkout page

// ============================================
// WISHLIST ROUTES
// ============================================
router.get("/wishlist", auth, CustomerWishlistController.getWishlist);
router.get("/wishlist/count", auth, CustomerWishlistController.getWishlistCount);
router.post("/wishlist/add", auth, CustomerWishlistController.addToWishlist);
router.delete("/wishlist/:variant_id", auth, CustomerWishlistController.removeFromWishlist);
router.get("/wishlist/check/:variant_id", auth, CustomerWishlistController.checkWishlist);

module.exports = router;