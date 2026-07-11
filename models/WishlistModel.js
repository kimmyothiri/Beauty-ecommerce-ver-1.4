// src/models/WishlistModel.js

const db = require('../config/db');

class WishlistModel {
  static async getOrCreate(customerId) {
    // ✅ Use lowercase table names
    let [wishlist] = await db.query(
      "SELECT wishlist_id FROM wishlist WHERE customer_id = ?",
      [customerId]
    );

    if (wishlist.length === 0) {
      const [result] = await db.query(
        "INSERT INTO wishlist (customer_id) VALUES (?)",
        [customerId]
      );
      wishlist = [{ wishlist_id: result.insertId }];
    }

    return wishlist[0].wishlist_id;
  }

  static async getItems(wishlistId) {
    // ✅ Use lowercase table names
    const [rows] = await db.query(`
      SELECT 
        wi.wishlist_item_id,
        wi.variant_id,
        wi.added_at,
        p.product_id,
        p.product_name,
        p.price,
        b.brand_name,
        pi.image_url
      FROM wishlist_item wi
      JOIN product_variation pv ON wi.variant_id = pv.variant_id
      JOIN product p ON pv.product_id = p.product_id
      LEFT JOIN brand b ON p.brand_id = b.brand_id
      LEFT JOIN product_image pi ON p.product_id = pi.product_id AND pi.is_primary = 1
      WHERE wi.wishlist_id = ?
      ORDER BY wi.added_at DESC
    `, [wishlistId]);
    return rows;
  }

  static async getByCustomer(customerId) {
    const wishlistId = await this.getOrCreate(customerId);
    const items = await this.getItems(wishlistId);
    return items;
  }

  static async addItem(wishlistId, variantId) {
    // Check if item already exists
    const [existing] = await db.query(
      "SELECT wishlist_item_id FROM wishlist_item WHERE wishlist_id = ? AND variant_id = ?",
      [wishlistId, variantId]
    );

    if (existing.length > 0) {
      return false;
    }

    await db.query(
      "INSERT INTO wishlist_item (wishlist_id, variant_id) VALUES (?, ?)",
      [wishlistId, variantId]
    );
    return true;
  }

  static async removeItem(wishlistId, variantId) {
    await db.query(
      "DELETE FROM wishlist_item WHERE wishlist_id = ? AND variant_id = ?",
      [wishlistId, variantId]
    );
  }

  static async checkItem(customerId, variantId) {
    const [wishlist] = await db.query(
      "SELECT wishlist_id FROM wishlist WHERE customer_id = ?",
      [customerId]
    );

    if (wishlist.length === 0) {
      return false;
    }

    const [result] = await db.query(
      "SELECT wishlist_item_id FROM wishlist_item WHERE wishlist_id = ? AND variant_id = ?",
      [wishlist[0].wishlist_id, variantId]
    );

    return result.length > 0;
  }
}

module.exports = WishlistModel;