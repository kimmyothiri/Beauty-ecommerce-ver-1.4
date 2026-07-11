// src/controllers/customer/CustomerWishlistController.js

const WishlistModel = require('../../models/WishlistModel');

class CustomerWishlistController {
  // Get wishlist
  static async getWishlist(req, res) {
    try {
      const customerId = req.user?.customer_id || req.user?.id;
      
      if (!customerId) {
        return res.status(401).json({ message: "Customer not found" });
      }

      const items = await WishlistModel.getByCustomer(customerId);
      res.json(items);
    } catch (error) {
      console.error('Get wishlist error:', error);
      res.status(500).json({ message: error.message });
    }
  }

  // ✅ GET wishlist count
  static async getWishlistCount(req, res) {
    try {
      const customerId = req.user?.customer_id || req.user?.id;
      
      if (!customerId) {
        return res.json({ count: 0 });
      }

      const items = await WishlistModel.getByCustomer(customerId);
      res.json({ count: items.length });
    } catch (error) {
      console.error('Get wishlist count error:', error);
      res.status(500).json({ count: 0, message: error.message });
    }
  }

  // Add to wishlist
  static async addToWishlist(req, res) {
    try {
      const customerId = req.user?.customer_id || req.user?.id;
      const { product_id } = req.body;

      if (!customerId) {
        return res.status(401).json({ message: "Customer not found" });
      }

      if (!product_id) {
        return res.status(400).json({ message: "Product ID is required" });
      }

      // Get variant_id for the product
      const db = require('../../config/db');
      const [variant] = await db.query(
        'SELECT variant_id FROM product_variation WHERE product_id = ? LIMIT 1',
        [product_id]
      );

      if (!variant || variant.length === 0) {
        return res.status(400).json({ message: "No variant found for this product" });
      }

      const variantId = variant[0].variant_id;
      const wishlistId = await WishlistModel.getOrCreate(customerId);
      const added = await WishlistModel.addItem(wishlistId, variantId);

      if (!added) {
        return res.status(400).json({ message: "Item already in wishlist" });
      }

      // Dispatch event for header update
      if (typeof window !== 'undefined') {
        // This will only work on the client side
      }

      res.json({ success: true, message: "Added to wishlist" });
    } catch (error) {
      console.error('Add to wishlist error:', error);
      res.status(500).json({ message: error.message });
    }
  }

  // Remove from wishlist
  static async removeFromWishlist(req, res) {
    try {
      const customerId = req.user?.customer_id || req.user?.id;
      const { variant_id } = req.params;

      if (!customerId) {
        return res.status(401).json({ message: "Customer not found" });
      }

      const wishlistId = await WishlistModel.getOrCreate(customerId);
      await WishlistModel.removeItem(wishlistId, variant_id);

      res.json({ success: true, message: "Removed from wishlist" });
    } catch (error) {
      console.error('Remove from wishlist error:', error);
      res.status(500).json({ message: error.message });
    }
  }

  // Check if in wishlist
  static async checkWishlist(req, res) {
    try {
      const customerId = req.user?.customer_id || req.user?.id;
      const { variant_id } = req.params;

      if (!customerId) {
        return res.status(401).json({ message: "Customer not found" });
      }

      const inWishlist = await WishlistModel.checkItem(customerId, variant_id);
      res.json({ in_wishlist: inWishlist });
    } catch (error) {
      console.error('Check wishlist error:', error);
      res.status(500).json({ message: error.message });
    }
  }
}

module.exports = CustomerWishlistController;