const express = require("express");
const router = express.Router();
const ProductController = require("../controllers/ProductController");

// Public routes
router.get("/", ProductController.getProducts);
router.get("/search", ProductController.searchProducts);
router.get("/low-stock", ProductController.getLowStockProducts);
router.get("/expiring", ProductController.getExpiringProducts);
router.get("/:id", ProductController.getProductById);

// Admin routes (you might want to add auth middleware)
router.post("/", ProductController.createProduct);
router.put("/:id", ProductController.updateProduct);
router.patch("/:id/stock", ProductController.updateStock);
router.delete("/:id", ProductController.deleteProduct);

module.exports = router;