const express = require("express");
const router = express.Router();
const CategoryController = require("../controllers/CategoryController");
const { auth, adminAuth } = require("../middleware/auth");

// Public routes
router.get("/", CategoryController.getAll);
router.get("/:id", CategoryController.getById);
router.get("/:id/products", CategoryController.getWithProducts);

// Admin routes
router.post("/", auth, adminAuth, CategoryController.create);
router.put("/:id", auth, adminAuth, CategoryController.update);
router.delete("/:id", auth, adminAuth, CategoryController.delete);

module.exports = router;