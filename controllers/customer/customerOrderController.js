// src/controllers/customer/CustomerOrderController.js

const OrderModel = require('../../models/OrderModel');
const CartModel = require('../../models/CartModel');
const InventoryModel = require('../../models/InventoryModel');
const CustomerModel = require('../../models/CustomerModel');
const db = require('../../config/db');

class CustomerOrderController {
  
  // Create order from cart
  static async createOrder(req, res) {
    try {
      const customerId = req.user?.customer_id || req.user?.id;
      const { 
        shipping_info, 
        payment_method, 
        items, 
        total,
        transaction_id,
        screenshot_url,
        save_info,
        notes
      } = req.body;

      console.log('📦 Creating order for customer:', customerId);
      console.log('📦 Payment method:', payment_method);
      console.log('📦 Items count:', items?.length);

      if (!customerId) {
        return res.status(401).json({ 
          success: false,
          message: "Customer not found" 
        });
      }

      if (!items || items.length === 0) {
        return res.status(400).json({ 
          success: false,
          message: "No items in order" 
        });
      }

      if (!shipping_info?.address) {
        return res.status(400).json({ 
          success: false,
          message: "Shipping address is required" 
        });
      }

      if (!shipping_info?.city) {
        return res.status(400).json({ 
          success: false,
          message: "City is required" 
        });
      }

      const connection = await db.getConnection();
      await connection.beginTransaction();

      try {
        // Determine payment status and order status based on method
        let paymentStatus = 'pending';
        let orderStatus = 'pending';
        
        if (payment_method === 'cash_on_delivery') {
          paymentStatus = 'pending';
          orderStatus = 'processing';
        } else {
          if (transaction_id || screenshot_url) {
            paymentStatus = 'pending_verification';
            orderStatus = 'pending';
          } else {
            paymentStatus = 'pending';
            orderStatus = 'pending';
          }
        }

        const fullShippingAddress = `${shipping_info.address}, ${shipping_info.city}${shipping_info.state ? ', ' + shipping_info.state : ''}${shipping_info.zipCode ? ', ' + shipping_info.zipCode : ''}, Myanmar`;

        console.log('📦 Creating order with:', {
          customerId,
          total,
          shipping_address: fullShippingAddress,
          orderStatus
        });

        // ✅ Create Order - WITHOUT payment_method
        const orderId = await OrderModel.create(customerId, {
          total: total || 0,
          shipping_address: fullShippingAddress,
          transaction_id: transaction_id || null,
          screenshot_url: screenshot_url || null,
          payment_status: paymentStatus,
          order_status: orderStatus,
          notes: notes || null
        });

        console.log('✅ Order created with ID:', orderId);

        // ✅ Create Payment record in Payment table
        await connection.query(`
          INSERT INTO Payment (
            order_id,
            payment_method,
            amount_paid,
            payment_date,
            payment_status,
            transaction_id
          ) VALUES (?, ?, ?, NOW(), ?, ?)
        `, [
          orderId,
          payment_method || 'cash_on_delivery',
          total || 0,
          paymentStatus,
          transaction_id || `ORDER-${orderId}-${Date.now()}`
        ]);
        console.log('💳 Payment record created for order:', orderId);

        // Create order items
        for (const item of items) {
          const subtotal = (item.price || 0) * (item.quantity || 0);
          await OrderModel.createItem(orderId, item.variant_id, item.quantity, subtotal);
          console.log(`📦 Added item: variant ${item.variant_id}, quantity ${item.quantity}`);
          
          if (InventoryModel.reduceStock) {
            await InventoryModel.reduceStock(item.variant_id, item.quantity);
          }
        }

        // Clear cart
        if (typeof OrderModel.clearCart === 'function') {
          await OrderModel.clearCart(customerId);
          console.log('🗑️ Cart cleared');
        }

        // Save shipping info if requested
        if (save_info) {
          try {
            if (typeof CustomerModel.updateShippingAddress === 'function') {
              await CustomerModel.updateShippingAddress(
                customerId, 
                shipping_info.address, 
                shipping_info.phone,
                shipping_info.city
              );
              console.log('✅ Shipping info saved');
            }
          } catch (error) {
            console.warn('⚠️ Could not save shipping info:', error.message);
          }
        }

        await connection.commit();

        const responseMessage = payment_method === 'cash_on_delivery' 
          ? 'Order placed successfully! Pay on delivery.' 
          : 'Order placed successfully! We will verify your payment.';

        res.status(201).json({
          success: true,
          order_id: orderId,
          message: responseMessage,
          payment_status: paymentStatus,
          order_status: orderStatus
        });

      } catch (error) {
        await connection.rollback();
        console.error('❌ Order creation error:', error);
        throw error;
      } finally {
        connection.release();
      }
    } catch (error) {
      console.error('❌ Create order error:', error);
      res.status(500).json({ 
        success: false,
        message: error.message || 'Failed to create order'
      });
    }
  }

  // Get order by ID
  static async getOrderById(req, res) {
    try {
      const { id } = req.params;
      const customerId = req.user?.customer_id || req.user?.id;

      console.log('🔍 Fetching order:', id);

      const order = await OrderModel.findById(id);

      if (!order || order.customer_id !== customerId) {
        return res.status(404).json({ 
          success: false,
          message: "Order not found" 
        });
      }

      const items = await OrderModel.getOrderItems(id);
      order.items = items;

      // Get payment info
      const [payment] = await db.query(
        'SELECT * FROM Payment WHERE order_id = ?',
        [id]
      );
      order.payment = payment[0] || null;

      res.json(order);
    } catch (error) {
      console.error('Get order error:', error);
      res.status(500).json({ 
        success: false,
        message: error.message 
      });
    }
  }

  // Get all orders for customer
  static async getOrders(req, res) {
    try {
      const customerId = req.user?.customer_id || req.user?.id;

      console.log('📋 Fetching orders for customer:', customerId);

      const orders = await OrderModel.findByCustomer(customerId);

      for (const order of orders) {
        order.items = await OrderModel.getOrderItems(order.order_id);
      }

      res.json(orders);
    } catch (error) {
      console.error('Get orders error:', error);
      res.status(500).json({ 
        success: false,
        message: error.message 
      });
    }
  }
}

module.exports = CustomerOrderController;