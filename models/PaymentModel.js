const db = require('../config/db');

class PaymentModel {
  static async getMethods(activeOnly = true) {
    const query = `
      SELECT 
        id,
        method_name,
        account_name,
        account_number,
        phone_number,
        qr_code_url,
        instructions,
        display_order
      FROM payment_methods
      ${activeOnly ? 'WHERE is_active = 1' : ''}
      ORDER BY display_order ASC, id ASC
    `;
    const [rows] = await db.query(query);
    return rows;
  }

  static async getAllMethods() {
    const [rows] = await db.query(`
      SELECT 
        id,
        method_name,
        account_name,
        account_number,
        phone_number,
        qr_code_url,
        instructions,
        is_active,
        display_order,
        created_at,
        updated_at
      FROM payment_methods
      ORDER BY display_order ASC, id ASC
    `);
    return rows;
  }

  static async createMethod(data) {
    const {
      method_name,
      account_name,
      account_number,
      phone_number,
      qr_code_url,
      instructions,
      display_order,
      is_active
    } = data;

    const [result] = await db.query(`
      INSERT INTO payment_methods (
        method_name,
        account_name,
        account_number,
        phone_number,
        qr_code_url,
        instructions,
        display_order,
        is_active,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `, [
      method_name,
      account_name,
      account_number,
      phone_number || null,
      qr_code_url || null,
      instructions || null,
      display_order || 0,
      is_active !== undefined ? (is_active ? 1 : 0) : 1
    ]);
    return result.insertId;
  }

  static async updateMethod(id, data) {
    const {
      method_name,
      account_name,
      account_number,
      phone_number,
      qr_code_url,
      instructions,
      display_order,
      is_active
    } = data;

    await db.query(`
      UPDATE payment_methods SET
        method_name = ?,
        account_name = ?,
        account_number = ?,
        phone_number = ?,
        qr_code_url = ?,
        instructions = ?,
        display_order = ?,
        is_active = ?,
        updated_at = NOW()
      WHERE id = ?
    `, [
      method_name,
      account_name,
      account_number,
      phone_number || null,
      qr_code_url || null,
      instructions || null,
      display_order || 0,
      is_active !== undefined ? (is_active ? 1 : 0) : 1,
      id
    ]);
  }

  static async toggleMethod(id, isActive) {
    await db.query(
      'UPDATE payment_methods SET is_active = ?, updated_at = NOW() WHERE id = ?',
      [isActive ? 1 : 0, id]
    );
  }

  static async deleteMethod(id) {
    await db.query('DELETE FROM payment_methods WHERE id = ?', [id]);
  }

  static async findMethod(id) {
    const [rows] = await db.query(
      'SELECT * FROM payment_methods WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  }

  static async getCustomerPayments(customerId) {
    const [rows] = await db.query(`
      SELECT 
        p.payment_id,
        p.order_id,
        p.amount_paid as amount,
        p.payment_method,
        p.payment_status,
        p.payment_date,
        p.transaction_id,
        o.order_status,
        o.total_amount
      FROM Payment p
      JOIN \`Order\` o ON p.order_id = o.order_id
      WHERE o.customer_id = ?
      ORDER BY p.payment_date DESC
    `, [customerId]);
    return rows;
  }

  static async getStats() {
    const [rows] = await db.query(`
      SELECT 
        COUNT(*) as total_payments,
        SUM(amount_paid) as total_amount,
        COUNT(CASE WHEN payment_status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN payment_status = 'pending' THEN 1 END) as pending,
        COUNT(CASE WHEN payment_status = 'failed' THEN 1 END) as failed
      FROM Payment
    `);
    return rows[0];
  }
}

module.exports = PaymentModel;