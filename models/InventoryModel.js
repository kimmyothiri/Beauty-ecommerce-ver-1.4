const db = require('../config/db');

class InventoryModel {
  static async findAll() {
    const [rows] = await db.query(`
      SELECT 
        p.product_id,
        p.product_name,
        b.brand_name,
        pv.variant_id,
        pv.color,
        pv.size,
        COALESCE(i.quantity_in_stock, 0) as total_stock,
        i.reorder_level,
        i.last_updated,
        CASE 
          WHEN COALESCE(i.quantity_in_stock, 0) <= 0 THEN 'out_of_stock'
          WHEN COALESCE(i.quantity_in_stock, 0) <= 10 THEN 'low_stock'
          ELSE 'in_stock'
        END as status
      FROM Product p
      LEFT JOIN Brand b ON p.brand_id = b.brand_id
      LEFT JOIN Product_Variation pv ON p.product_id = pv.product_id
      LEFT JOIN Inventory i ON pv.variant_id = i.variant_id
      WHERE p.is_active = 1
      ORDER BY p.product_name ASC
    `);
    return rows;
  }

  static async findByVariantId(variantId) {
    const [rows] = await db.query(
      "SELECT variant_id FROM Product_Variation WHERE variant_id = ?",
      [variantId]
    );
    return rows[0] || null;
  }

  static async getInventory(variantId) {
    const [rows] = await db.query(
      "SELECT inventory_id, quantity_in_stock, reorder_level FROM Inventory WHERE variant_id = ?",
      [variantId]
    );
    return rows[0] || null;
  }

  static async create(variantId, quantity, reorderLevel = 10) {
    const [result] = await db.query(
      "INSERT INTO Inventory (variant_id, quantity_in_stock, reorder_level) VALUES (?, ?, ?)",
      [variantId, quantity, reorderLevel]
    );
    return result.insertId;
  }

  static async update(variantId, newQuantity) {
    await db.query(
      "UPDATE Inventory SET quantity_in_stock = ?, last_updated = NOW() WHERE variant_id = ?",
      [newQuantity, variantId]
    );
  }

  static async addStock(variantId, quantity) {
    const [result] = await db.query(
      "UPDATE Inventory SET quantity_in_stock = quantity_in_stock + ?, last_updated = NOW() WHERE variant_id = ?",
      [quantity, variantId]
    );
    return result.affectedRows;
  }

  static async reduceStock(variantId, quantity) {
    const [result] = await db.query(
      "UPDATE Inventory SET quantity_in_stock = quantity_in_stock - ? WHERE variant_id = ? AND quantity_in_stock >= ?",
      [quantity, variantId, quantity]
    );
    return result.affectedRows;
  }

  static async getLowStock(threshold = 10) {
    const [rows] = await db.query(`
      SELECT 
        p.product_id,
        p.product_name,
        b.brand_name,
        pv.variant_id,
        pv.color,
        pv.size,
        COALESCE(i.quantity_in_stock, 0) as stock,
        i.reorder_level
      FROM Product p
      LEFT JOIN Brand b ON p.brand_id = b.brand_id
      LEFT JOIN Product_Variation pv ON p.product_id = pv.product_id
      LEFT JOIN Inventory i ON pv.variant_id = i.variant_id
      WHERE COALESCE(i.quantity_in_stock, 0) <= ?
        AND p.is_active = 1
      ORDER BY stock ASC
    `, [threshold]);
    return rows;
  }
}

module.exports = InventoryModel;