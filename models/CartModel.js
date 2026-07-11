// src/models/CartModel.js
const db = require('../config/db');

class CartModel {
  
  // ✅ Get or create cart
  static async getOrCreate(customerId) {
    try {
      let [cart] = await db.query(
        "SELECT cart_id FROM cart WHERE customer_id = ?",
        [customerId]
      );

      if (cart.length === 0) {
        const [result] = await db.query(
          "INSERT INTO cart (customer_id, created_at) VALUES (?, NOW())",
          [customerId]
        );
        cart = [{ cart_id: result.insertId }];
      }

      return cart[0].cart_id;
    } catch (error) {
      console.error('Error in getOrCreate:', error);
      throw error;
    }
  }

  // ✅ Get cart items with stock - USING CORRECT COLUMN NAME
  static async getItems(cartId) {
    try {
      const [rows] = await db.query(`
        SELECT 
          ci.cart_item_id, 
          ci.variant_id, 
          ci.quantity,
          ci.added_at,
          p.product_id,
          p.product_name,
          p.price as base_price,
          pi.image_url,
          pv.size,
          pv.color,
          pv.shape,
          pv.price as variant_price,
          IFNULL(i.quantity_in_stock, 0) as stock_quantity  -- ✅ Use correct column name
        FROM cart_item ci
        LEFT JOIN product_variation pv ON ci.variant_id = pv.variant_id
        LEFT JOIN product p ON pv.product_id = p.product_id
        LEFT JOIN product_image pi ON p.product_id = pi.product_id AND pi.is_primary = 1
        LEFT JOIN inventory i ON pv.variant_id = i.variant_id
        WHERE ci.cart_id = ?
      `, [cartId]);
      return rows;
    } catch (error) {
      console.error('Error in getItems:', error);
      throw error;
    }
  }

  // ✅ Get cart by customer
  static async getCartByCustomer(customerId) {
    try {
      const cartId = await this.getOrCreate(customerId);
      const items = await this.getItems(cartId);
      
      // ✅ Filter out invalid items
      const validItems = items.filter(item => item.product_id !== null);
      const invalidItems = items.filter(item => item.product_id === null);
      
      // ✅ Auto-remove invalid items
      if (invalidItems.length > 0) {
        console.log('🗑️ Removing invalid cart items:', invalidItems.map(i => i.cart_item_id));
        for (const item of invalidItems) {
          await this.removeItem(item.cart_item_id);
        }
        const refreshedItems = await this.getItems(cartId);
        const itemsWithPrice = refreshedItems.map(item => ({
          ...item,
          price: item.variant_price || item.base_price || 0,
          stock_quantity: item.stock_quantity || 0
        }));
        const total = itemsWithPrice.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        return { items: itemsWithPrice, total, cart_id: cartId };
      }
      
      const itemsWithPrice = validItems.map(item => ({
        ...item,
        price: item.variant_price || item.base_price || 0,
        stock_quantity: item.stock_quantity || 0
      }));
      
      const total = itemsWithPrice.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      
      return { items: itemsWithPrice, total, cart_id: cartId };
    } catch (error) {
      console.error('Error in getCartByCustomer:', error);
      throw error;
    }
  }

  // ✅ Add item to cart with stock check
  static async addItem(cartId, variantId, quantity) {
    try {
      console.log('🛒 Adding item to cart:', { cartId, variantId, quantity });
      
      const [variant] = await db.query(
        "SELECT variant_id FROM product_variation WHERE variant_id = ?",
        [variantId]
      );
      
      if (variant.length === 0) {
        throw new Error('Product variant does not exist');
      }
      
      // ✅ Use correct column name: quantity_in_stock
      const [stockResult] = await db.query(
        "SELECT quantity_in_stock FROM inventory WHERE variant_id = ?",
        [variantId]
      );
      
      const availableStock = stockResult.length > 0 ? stockResult[0].quantity_in_stock : 0;
      
      const [existing] = await db.query(
        "SELECT cart_item_id, quantity FROM cart_item WHERE cart_id = ? AND variant_id = ?",
        [cartId, variantId]
      );

      let currentQuantity = existing.length > 0 ? existing[0].quantity : 0;
      let newTotalQuantity = currentQuantity + quantity;
      
      if (newTotalQuantity > availableStock) {
        throw new Error(`Only ${availableStock} items available in stock. You already have ${currentQuantity} in cart.`);
      }

      if (existing.length > 0) {
        await db.query(
          "UPDATE cart_item SET quantity = ? WHERE cart_item_id = ?",
          [newTotalQuantity, existing[0].cart_item_id]
        );
        console.log('✅ Updated existing item, new quantity:', newTotalQuantity);
      } else {
        await db.query(
          "INSERT INTO cart_item (cart_id, variant_id, quantity, added_at) VALUES (?, ?, ?, NOW())",
          [cartId, variantId, quantity]
        );
        console.log('✅ Added new item');
      }

      await db.query(
        "UPDATE cart SET updated_at = NOW() WHERE cart_id = ?",
        [cartId]
      );
      
      return true;
    } catch (error) {
      console.error('❌ Error in addItem:', error);
      throw error;
    }
  }

  // ✅ Update cart item with stock check
  static async updateItem(itemId, quantity) {
    try {
      const [itemResult] = await db.query(
        "SELECT variant_id, quantity FROM cart_item WHERE cart_item_id = ?",
        [itemId]
      );
      
      if (itemResult.length === 0) {
        throw new Error('Item not found in cart');
      }
      
      const variantId = itemResult[0].variant_id;
      
      // ✅ Use correct column name: quantity_in_stock
      const [stockResult] = await db.query(
        "SELECT quantity_in_stock FROM inventory WHERE variant_id = ?",
        [variantId]
      );
      
      const availableStock = stockResult.length > 0 ? stockResult[0].quantity_in_stock : 0;
      
      if (quantity > availableStock) {
        throw new Error(`Only ${availableStock} items available in stock.`);
      }

      if (quantity <= 0) {
        await db.query(
          "DELETE FROM cart_item WHERE cart_item_id = ?",
          [itemId]
        );
      } else {
        await db.query(
          "UPDATE cart_item SET quantity = ? WHERE cart_item_id = ?",
          [quantity, itemId]
        );
      }
      return true;
    } catch (error) {
      console.error('Error in updateItem:', error);
      throw error;
    }
  }

  // ✅ Remove item from cart
  static async removeItem(itemId) {
    try {
      await db.query(
        "DELETE FROM cart_item WHERE cart_item_id = ?",
        [itemId]
      );
      return true;
    } catch (error) {
      console.error('Error in removeItem:', error);
      throw error;
    }
  }

  // ✅ Get cart count
  static async getCount(customerId) {
    try {
      const [result] = await db.query(`
        SELECT COALESCE(SUM(ci.quantity), 0) as count
        FROM cart c
        JOIN cart_item ci ON c.cart_id = ci.cart_id
        WHERE c.customer_id = ?
      `, [customerId]);
      return result[0]?.count || 0;
    } catch (error) {
      console.error('Error in getCount:', error);
      throw error;
    }
  }

  // ✅ Clear cart
  static async clearCart(customerId) {
    try {
      const [cart] = await db.query(
        'SELECT cart_id FROM cart WHERE customer_id = ?',
        [customerId]
      );
      
      if (cart.length === 0) {
        return true;
      }
      
      await db.query(
        'DELETE FROM cart_item WHERE cart_id = ?',
        [cart[0].cart_id]
      );
      
      return true;
    } catch (error) {
      console.error('Error in clearCart:', error);
      throw error;
    }
  }
}

module.exports = CartModel;