const db = require('../config/db');

class SupplierModel {
  static async findAll() {
    const [rows] = await db.query('SELECT * FROM Supplier');
    return rows;
  }

  static async findById(supplierId) {
    const [rows] = await db.query(
      'SELECT * FROM Supplier WHERE supplier_id = ?',
      [supplierId]
    );
    return rows[0] || null;
  }
}

module.exports = SupplierModel;