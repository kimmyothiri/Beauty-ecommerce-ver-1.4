// src/controllers/customer/CustomerCartController.js
const CartModel = require('../../models/CartModel');
const db = require('../../config/db');

class CustomerCartController {
  
  // ✅ Get cart count
  static async getCartCount(req, res) {
    try {
      const customerId = req.user?.customer_id || req.user?.id;
      
      console.log('🔍 Get cart count for customer:', customerId);
      
      if (!customerId) {
        return res.json({ count: 0 });
      }
      
      const count = await CartModel.getCount(customerId);
      console.log('📦 Cart count:', count);
      
      res.json({ count });
    } catch (error) {
      console.error('Get cart count error:', error);
      res.status(500).json({ message: error.message });
    }
  }

  // ✅ Get cart
  static async getCart(req, res) {
    try {
      const customerId = req.user?.customer_id || req.user?.id;
      
      if (!customerId) {
        return res.json({ items: [], total: 0 });
      }
      
      const cart = await CartModel.getCartByCustomer(customerId);
      res.json(cart);
    } catch (error) {
      console.error('Get cart error:', error);
      res.status(500).json({ message: error.message });
    }
  }

  // ✅ Add to cart - with better error handling
  static async addToCart(req, res) {
    try {
      const customerId = req.user?.customer_id || req.user?.id;
      const { product_id, quantity, variant_id } = req.body;
      
      console.log('🛒 Adding to cart:', { customerId, product_id, variant_id, quantity });
      
      if (!customerId) {
        return res.status(401).json({ 
          success: false, 
          message: "Customer not authenticated" 
        });
      }

      if (!quantity || quantity <= 0) {
        return res.status(400).json({ 
          success: false, 
          message: "Invalid quantity" 
        });
      }

      // Get or create cart
      const cartId = await CartModel.getOrCreate(customerId);
      console.log('📦 Cart ID:', cartId);
      
      // Get variant ID
      let finalVariantId = variant_id;
      
      if (!finalVariantId && product_id) {
        const [defaultVariant] = await db.query(
          'SELECT variant_id FROM product_variation WHERE product_id = ? LIMIT 1',
          [product_id]
        );
        if (defaultVariant.length > 0) {
          finalVariantId = defaultVariant[0].variant_id;
        } else {
          const [result] = await db.query(
            'INSERT INTO product_variation (product_id, price) VALUES (?, 0)',
            [product_id]
          );
          finalVariantId = result.insertId;
        }
      }

      if (!finalVariantId) {
        return res.status(400).json({ 
          success: false, 
          message: "No variant found for this product" 
        });
      }

      // Add item to cart
      await CartModel.addItem(cartId, finalVariantId, quantity);

      // Get updated count
      const count = await CartModel.getCount(customerId);

      res.json({ 
        success: true, 
        message: "Item added to cart",
        cart_count: count
      });
    } catch (error) {
      console.error('❌ Add to cart error:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message 
      });
    }
  }

  // ✅ Update cart item
  static async updateCartItem(req, res) {
    try {
      const { item_id } = req.params;
      const { quantity } = req.body;
      
      await CartModel.updateItem(item_id, quantity);
      res.json({ 
        success: true, 
        message: "Cart updated" 
      });
    } catch (error) {
      console.error('Update cart error:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message 
      });
    }
  }

  // ✅ Remove from cart
  static async removeFromCart(req, res) {
    try {
      const { item_id } = req.params;
      await CartModel.removeItem(item_id);
      res.json({ 
        success: true, 
        message: "Item removed from cart" 
      });
    } catch (error) {
      console.error('Remove from cart error:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message 
      });
    }
  }
}

module.exports = CustomerCartController;