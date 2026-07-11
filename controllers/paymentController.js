// src/controllers/PaymentController.js

const PaymentModel = require('../models/PaymentModel');
const OrderModel = require('../models/OrderModel');
const db = require('../config/db');

class PaymentController {
  
  // ============================================================
  // GET PAYMENT METHODS (For Customers)
  // ============================================================
  static async getPaymentMethods(req, res) {
    try {
      const [methods] = await db.query(`
        SELECT 
          id,
          method_name,
          account_name,
          account_number,
          phone_number,
          qr_code_url,
          instructions,
          display_order,
          available_cities,
          is_active
        FROM payment_methods
        WHERE is_active = 1
        ORDER BY display_order ASC, id ASC
      `);
      
      const methodsWithData = methods.map(m => ({
        ...m,
        available_cities: m.available_cities ? JSON.parse(m.available_cities) : []
      }));
      
      res.json({ success: true, methods: methodsWithData });
    } catch (error) {
      console.error('Error fetching payment methods:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // GET CUSTOMER PAYMENT HISTORY
  // ============================================================
  static async getCustomerPayments(req, res) {
    try {
      const customerId = req.user.customer_id;
      
      const [payments] = await db.query(`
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
      
      res.json({ success: true, payments });
    } catch (error) {
      console.error('Error fetching customer payments:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ADMIN: GET ALL PAYMENT METHODS
  // ============================================================
  static async getAllPaymentMethods(req, res) {
    try {
      const [methods] = await db.query(`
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
          available_cities,
          created_at,
          updated_at
        FROM payment_methods
        ORDER BY display_order ASC, id ASC
      `);
      
      const methodsWithData = methods.map(m => ({
        ...m,
        available_cities: m.available_cities ? JSON.parse(m.available_cities) : []
      }));
      
      res.json({ success: true, methods: methodsWithData });
    } catch (error) {
      console.error('Error fetching all payment methods:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ADMIN: CREATE PAYMENT METHOD
  // ============================================================
  static async createPaymentMethod(req, res) {
    try {
      const { 
        method_name, 
        account_name, 
        account_number, 
        phone_number, 
        qr_code_url, 
        instructions, 
        display_order, 
        is_active,
        available_cities 
      } = req.body;

      if (!method_name || !account_name || !account_number) {
        return res.status(400).json({
          success: false,
          message: 'Method name, account name, and account number are required'
        });
      }

      const citiesJson = available_cities ? JSON.stringify(available_cities) : '[]';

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
          available_cities,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `, [
        method_name,
        account_name,
        account_number,
        phone_number || null,
        qr_code_url || null,
        instructions || null,
        display_order || 0,
        is_active !== undefined ? (is_active ? 1 : 0) : 1,
        citiesJson
      ]);

      res.json({
        success: true,
        message: 'Payment method created successfully',
        id: result.insertId
      });
    } catch (error) {
      console.error('Error creating payment method:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ADMIN: UPDATE PAYMENT METHOD
  // ============================================================
  static async updatePaymentMethod(req, res) {
    try {
      const { id } = req.params;
      const { 
        method_name, 
        account_name, 
        account_number, 
        phone_number, 
        qr_code_url, 
        instructions, 
        display_order, 
        is_active,
        available_cities 
      } = req.body;

      const [existing] = await db.query(
        'SELECT id FROM payment_methods WHERE id = ?',
        [id]
      );

      if (existing.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Payment method not found'
        });
      }

      const citiesJson = available_cities ? JSON.stringify(available_cities) : '[]';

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
          available_cities = ?,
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
        citiesJson,
        id
      ]);

      res.json({
        success: true,
        message: 'Payment method updated successfully'
      });
    } catch (error) {
      console.error('Error updating payment method:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ADMIN: TOGGLE PAYMENT METHOD
  // ============================================================
  static async togglePaymentMethod(req, res) {
    try {
      const { id } = req.params;

      const [method] = await db.query(
        'SELECT is_active FROM payment_methods WHERE id = ?',
        [id]
      );

      if (method.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Payment method not found'
        });
      }

      const newStatus = method[0].is_active ? 0 : 1;

      await db.query(
        'UPDATE payment_methods SET is_active = ?, updated_at = NOW() WHERE id = ?',
        [newStatus, id]
      );

      res.json({
        success: true,
        message: `Payment method ${newStatus ? 'activated' : 'deactivated'} successfully`
      });
    } catch (error) {
      console.error('Error toggling payment method:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ADMIN: DELETE PAYMENT METHOD
  // ============================================================
  static async deletePaymentMethod(req, res) {
    try {
      const { id } = req.params;

      const [existing] = await db.query(
        'SELECT id FROM payment_methods WHERE id = ?',
        [id]
      );

      if (existing.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Payment method not found'
        });
      }

      await db.query('DELETE FROM payment_methods WHERE id = ?', [id]);

      res.json({
        success: true,
        message: 'Payment method deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting payment method:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ADMIN: CONFIRM PAYMENT (For Digital Payments)
  // ============================================================
  static async confirmPayment(req, res) {
    try {
      const { orderId } = req.params;
      const { transaction_id } = req.body;

      const order = await OrderModel.findById(orderId);
      if (!order) {
        return res.status(404).json({ success: false, message: 'Order not found' });
      }

      // Update order status
      await OrderModel.confirmPayment(orderId, transaction_id, req.user?.name || 'Admin');

      // Create payment record
      await OrderModel.createPayment(orderId, order.total_amount, transaction_id);

      res.json({ success: true, message: 'Payment confirmed successfully' });
    } catch (error) {
      console.error('Confirm payment error:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ ADMIN: UPDATE PAYMENT STATUS (For COD and Manual Updates)
  // ============================================================
  static async updatePaymentStatus(req, res) {
    try {
      const { orderId } = req.params;
      const { payment_status } = req.body; // 'paid', 'pending', 'failed'

      // Validate payment status
      const validStatuses = ['paid', 'pending', 'failed', 'refunded'];
      if (!validStatuses.includes(payment_status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid payment status. Must be one of: ' + validStatuses.join(', ')
        });
      }

      // Check if order exists
      const [order] = await db.query(
        'SELECT order_id, order_status, payment_status FROM `Order` WHERE order_id = ?',
        [orderId]
      );

      if (order.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      // Update Order table
      await db.query(`
        UPDATE \`Order\` 
        SET payment_status = ?, 
            updated_at = NOW() 
        WHERE order_id = ?
      `, [payment_status, orderId]);

      // Also update Payment table
      await db.query(`
        UPDATE Payment 
        SET payment_status = ?, 
            payment_date = NOW() 
        WHERE order_id = ?
      `, [payment_status, orderId]);

      // If payment is marked as paid, also update order status to 'processing'
      if (payment_status === 'paid') {
        await db.query(`
          UPDATE \`Order\` 
          SET order_status = 'processing' 
          WHERE order_id = ? AND order_status = 'pending'
        `, [orderId]);
      }

      res.json({
        success: true,
        message: `Payment status updated to '${payment_status}' successfully`
      });
    } catch (error) {
      console.error('Error updating payment status:', error);
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // ============================================================
  // ADMIN: GET PAYMENT STATS
  // ============================================================
  static async getPaymentStats(req, res) {
    try {
      // Today
      const [today] = await db.query(`
        SELECT 
          COALESCE(SUM(total_amount), 0) as revenue,
          COUNT(*) as orders
        FROM \`Order\`
        WHERE DATE(order_date) = CURDATE()
          AND payment_status = 'paid'
      `);

      // This Week
      const [thisWeek] = await db.query(`
        SELECT 
          COALESCE(SUM(total_amount), 0) as revenue,
          COUNT(*) as orders
        FROM \`Order\`
        WHERE YEARWEEK(order_date) = YEARWEEK(CURDATE())
          AND payment_status = 'paid'
      `);

      // This Month
      const [thisMonth] = await db.query(`
        SELECT 
          COALESCE(SUM(total_amount), 0) as revenue,
          COUNT(*) as orders
        FROM \`Order\`
        WHERE MONTH(order_date) = MONTH(CURDATE())
          AND YEAR(order_date) = YEAR(CURDATE())
          AND payment_status = 'paid'
      `);

      // Pending
      const [pending] = await db.query(`
        SELECT COUNT(*) as count
        FROM \`Order\`
        WHERE payment_status = 'pending'
      `);

      // Payment Methods
      const [methods] = await db.query(`
        SELECT 
          payment_method,
          COUNT(*) as count,
          COALESCE(SUM(total_amount), 0) as total
        FROM \`Order\`
        WHERE payment_status = 'paid'
        GROUP BY payment_method
        ORDER BY total DESC
      `);

      // Recent payments
      const [recent] = await db.query(`
        SELECT 
          o.order_id,
          c.customer_name,
          o.total_amount,
          o.payment_method,
          o.order_date,
          o.payment_status
        FROM \`Order\` o
        LEFT JOIN Customer c ON o.customer_id = c.customer_id
        WHERE o.payment_status = 'paid'
        ORDER BY o.order_date DESC
        LIMIT 10
      `);

      res.json({
        success: true,
        data: {
          today: { 
            revenue: Number(today[0]?.revenue) || 0, 
            orders: Number(today[0]?.orders) || 0 
          },
          thisWeek: { 
            revenue: Number(thisWeek[0]?.revenue) || 0, 
            orders: Number(thisWeek[0]?.orders) || 0 
          },
          thisMonth: { 
            revenue: Number(thisMonth[0]?.revenue) || 0, 
            orders: Number(thisMonth[0]?.orders) || 0 
          },
          pending: Number(pending[0]?.count) || 0,
          paymentMethods: methods.map(m => ({
            method: m.payment_method || 'Unknown',
            count: Number(m.count) || 0,
            total: Number(m.total) || 0
          })),
          recentPayments: recent.map(r => ({
            order_id: r.order_id,
            customer_name: r.customer_name || 'Guest',
            amount: Number(r.total_amount) || 0,
            method: r.payment_method || 'N/A',
            date: r.order_date,
            status: r.payment_status
          }))
        }
      });
    } catch (error) {
      console.error('Get payment stats error:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }
}

module.exports = PaymentController;