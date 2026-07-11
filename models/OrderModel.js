const db = require('../config/db');

class OrderModel {
  static async findById(orderId) {
    const [rows] = await db.query(
      `SELECT o.*, c.customer_name, c.email, c.phone_number, c.address,
              o.payment_status, o.transaction_id, o.screenshot_url,
              o.payment_verified_at, o.verified_by, o.rejection_reason
       FROM \`Order\` o
       LEFT JOIN Customer c ON o.customer_id = c.customer_id
       WHERE o.order_id = ?`,
      [orderId]
    );
    return rows[0] || null;
  }

  static async findAll() {
    const [rows] = await db.query(
      `SELECT o.*, c.customer_name, c.email, c.phone_number,
              o.payment_status, o.transaction_id, o.screenshot_url,
              o.payment_verified_at, o.verified_by, o.rejection_reason
       FROM \`Order\` o
       LEFT JOIN Customer c ON o.customer_id = c.customer_id
       ORDER BY o.order_date DESC`
    );
    return rows;
  }

  static async findByCustomer(customerId) {
    const [rows] = await db.query(
      `SELECT 
        o.order_id,
        o.customer_id,
        o.order_date,
        o.total_amount,
        o.order_status,
        o.shipping_address,
        o.created_at,
        o.updated_at,
        o.payment_status,
        o.transaction_id,
        o.screenshot_url
      FROM \`Order\` o
      WHERE o.customer_id = ?
      ORDER BY o.order_date DESC`,
      [customerId]
    );
    return rows;
  }

  static async findPending() {
    const [rows] = await db.query(
      `SELECT o.order_id, o.customer_id, o.total_amount, o.order_date, 
              o.order_status, o.shipping_address, o.payment_status,
              o.transaction_id, o.screenshot_url,
              c.customer_name, c.email
       FROM \`Order\` o
       LEFT JOIN Customer c ON o.customer_id = c.customer_id
       WHERE o.payment_status = 'pending'
       ORDER BY o.order_date DESC`
    );
    return rows;
  }

  static async getOrderItems(orderId) {
    const [rows] = await db.query(
      `SELECT 
        oi.order_item_id,
        oi.variant_id,
        oi.quantity,
        oi.subtotal,
        p.product_name,
        pi.image_url
      FROM Order_Item oi
      JOIN Product_Variation pv ON oi.variant_id = pv.variant_id
      JOIN Product p ON pv.product_id = p.product_id
      LEFT JOIN Product_Image pi ON p.product_id = pi.product_id AND pi.is_primary = 1
      WHERE oi.order_id = ?`,
      [orderId]
    );
    return rows;
  }

//  Update the create method

static async create(customerId, data) {
  const { 
    total, 
    shipping_address, 
    transaction_id,
    screenshot_url,
    payment_status,
    order_status,
    notes
  } = data;
  
  console.log('📦 OrderModel.create called');
  
  const [result] = await db.query(
    `INSERT INTO \`Order\` 
     (customer_id, order_date, total_amount, order_status, shipping_address, 
      transaction_id, screenshot_url, promotion_id, created_at, updated_at) 
     VALUES (?, NOW(), ?, ?, ?, ?, ?, NULL, NOW(), NOW())`,
    [
      customerId, 
      total || 0, 
      order_status || 'pending',
      shipping_address,
      transaction_id || null,
      screenshot_url || null
    ]
  );
  return result.insertId;
}

// Add this method to check if customer has a pending order
static async hasPendingOrder(customerId) {
  const [rows] = await db.query(
    `SELECT order_id FROM \`Order\` 
     WHERE customer_id = ? 
     AND order_status IN ('pending', 'processing') 
     LIMIT 1`,
    [customerId]
  );
  return rows.length > 0;
}

// Get order with payment details
static async findByIdWithPayment(orderId) {
  const [rows] = await db.query(
    `SELECT o.*, c.customer_name, c.email, c.phone_number
     FROM \`Order\` o
     LEFT JOIN Customer c ON o.customer_id = c.customer_id
     WHERE o.order_id = ?`,
    [orderId]
  );
  return rows[0] || null;
}

  static async createItem(orderId, variantId, quantity, subtotal) {
    await db.query(
      `INSERT INTO Order_Item (order_id, variant_id, quantity, subtotal) VALUES (?, ?, ?, ?)`,
      [orderId, variantId, quantity, subtotal]
    );
  }

  static async updateStatus(orderId, status) {
    await db.query(
      'UPDATE `Order` SET order_status = ?, updated_at = NOW() WHERE order_id = ?',
      [status, orderId]
    );
  }

  static async updatePaymentStatus(orderId, paymentStatus) {
    await db.query(
      `UPDATE \`Order\` SET payment_status = ?, updated_at = NOW() WHERE order_id = ?`,
      [paymentStatus, orderId]
    );
  }

  static async confirmPayment(orderId, transactionId, verifiedBy) {
    await db.query(
      `UPDATE \`Order\` 
       SET payment_status = 'paid', 
           order_status = 'processing',
           transaction_id = COALESCE(?, transaction_id),
           payment_verified_at = NOW(),
           verified_by = ?,
           updated_at = NOW() 
       WHERE order_id = ?`,
      [transactionId || `APPROVED-${Date.now()}`, verifiedBy || 'Admin', orderId]
    );
  }

  static async rejectPayment(orderId, reason) {
    await db.query(
      `UPDATE \`Order\` 
       SET payment_status = 'failed', 
           order_status = 'cancelled',
           updated_at = NOW(),
           rejection_reason = ?
       WHERE order_id = ?`,
      [reason || 'Payment verification failed', orderId]
    );
  }

  static async getSalesData(startDate, endDate, labelFormat) {
    const [rows] = await db.query(`
      SELECT 
        DATE_FORMAT(order_date, ?) as label,
        COUNT(*) as orders,
        SUM(total_amount) as total
      FROM \`Order\`
      WHERE order_status != 'cancelled'
        AND order_date BETWEEN ? AND ?
      GROUP BY DATE_FORMAT(order_date, ?)
      ORDER BY MIN(order_date) ASC
    `, [labelFormat, startDate, endDate, labelFormat]);
    return rows;
  }

  static async getTotals(startDate, endDate) {
    const [rows] = await db.query(`
      SELECT 
        COUNT(*) as total_orders,
        SUM(total_amount) as total_sales,
        AVG(total_amount) as avg_order_value,
        SUM((SELECT SUM(quantity) FROM Order_Item oi2 WHERE oi2.order_id = o.order_id)) as total_products_sold
      FROM \`Order\` o
      WHERE o.order_status != 'cancelled'
        AND o.order_date BETWEEN ? AND ?
    `, [startDate, endDate]);
    return rows[0];
  }

  static async getTopProducts(startDate, endDate, limit = 5) {
    const [rows] = await db.query(`
      SELECT 
        p.product_id,
        p.product_name,
        SUM(oi.quantity) as total_sold,
        SUM(oi.subtotal) as revenue
      FROM Order_Item oi
      JOIN \`Order\` o ON oi.order_id = o.order_id
      JOIN Product_Variation pv ON oi.variant_id = pv.variant_id
      JOIN Product p ON pv.product_id = p.product_id
      WHERE o.order_status != 'cancelled'
        AND o.order_date BETWEEN ? AND ?
      GROUP BY p.product_id, p.product_name
      ORDER BY revenue DESC
      LIMIT ?
    `, [startDate, endDate, limit]);
    return rows;
  }

  static async getTopSellingProduct(startDate, endDate) {
    const [rows] = await db.query(`
      SELECT 
        p.product_name
      FROM Order_Item oi
      JOIN \`Order\` o ON oi.order_id = o.order_id
      JOIN Product_Variation pv ON oi.variant_id = pv.variant_id
      JOIN Product p ON pv.product_id = p.product_id
      WHERE o.order_status != 'cancelled'
        AND o.order_date BETWEEN ? AND ?
      GROUP BY p.product_id, p.product_name
      ORDER BY SUM(oi.quantity) DESC
      LIMIT 1
    `, [startDate, endDate]);
    return rows[0] || null;
  }

  static async getRecentOrders(startDate, endDate, limit = 5) {
    const [rows] = await db.query(`
      SELECT 
        o.order_id,
        c.customer_name,
        o.total_amount,
        o.order_status,
        o.order_date
      FROM \`Order\` o
      LEFT JOIN Customer c ON o.customer_id = c.customer_id
      WHERE o.order_status != 'cancelled'
        AND o.order_date BETWEEN ? AND ?
      ORDER BY o.order_date DESC
      LIMIT ?
    `, [startDate, endDate, limit]);
    return rows;
  }

  static async createPayment(orderId, amount, transactionId) {
    await db.query(`
      INSERT INTO Payment (
        order_id,
        payment_method,
        amount_paid,
        payment_date,
        payment_status,
        transaction_id
      ) VALUES (?, 'Manual Confirmation', ?, NOW(), 'completed', ?)
    `, [orderId, amount, transactionId || `MANUAL-${Date.now()}`]);
  }

  static async clearCart(customerId) {
    const [cart] = await db.query(
      "SELECT cart_id FROM Cart WHERE customer_id = ?",
      [customerId]
    );

    if (cart.length > 0) {
      await db.query(
        "DELETE FROM Cart_Item WHERE cart_id = ?",
        [cart[0].cart_id]
      );
    } 
  }
}

module.exports = OrderModel;