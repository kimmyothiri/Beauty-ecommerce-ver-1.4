const db = require('../config/db');

class CategoryModel {
  static async findAll() {
    const [rows] = await db.query(`
      SELECT c.*, COUNT(pc.product_id) as product_count
      FROM Category c
      LEFT JOIN Product_Category pc ON c.category_id = pc.category_id
      GROUP BY c.category_id
    `);
    return rows;
  }

  static async findById(categoryId) {
    const [rows] = await db.query(
      'SELECT * FROM Category WHERE category_id = ?',
      [categoryId]
    );
    return rows[0] || null;
  }

  static async getProducts(categoryId) {
    const [rows] = await db.query(`
      SELECT p.* FROM Product p
      JOIN Product_Category pc ON p.product_id = pc.product_id
      WHERE pc.category_id = ? AND p.is_active = 1
    `, [categoryId]);
    return rows;
  }

  static async create(data) {
    const { category_name, description } = data;
    const [result] = await db.query(
      "INSERT INTO Category (category_name, description) VALUES (?, ?)",
      [category_name, description || null]
    );
    return result.insertId;
  }

  static async update(categoryId, data) {
    const { category_name, description } = data;
    const [result] = await db.query(
      "UPDATE Category SET category_name = ?, description = ? WHERE category_id = ?",
      [category_name, description || null, categoryId]
    );
    return result.affectedRows;
  }

  static async delete(categoryId) {
    const [result] = await db.query(
      "DELETE FROM Category WHERE category_id = ?",
      [categoryId]
    );
    return result.affectedRows;
  }
}

module.exports = CategoryModel;