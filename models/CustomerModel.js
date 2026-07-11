// src/models/CustomerModel.js
const db = require('../config/db');

class CustomerModel {
  
  // ✅ Find customer by email (JOIN user + customer)
  static async findByEmail(email) {
    try {
      const [rows] = await db.query(`
        SELECT 
          u.user_id,
          u.username,
          u.password_hash,
          u.email,
          u.status,
          u.last_login,
          c.customer_id,
          c.customer_name,
          c.phone_number,
          c.address,
          c.skin_type,
          c.allergies,
          c.created_at,
          c.updated_at
        FROM user u
        LEFT JOIN customer c ON u.user_id = c.user_id
        WHERE u.email = ?
      `, [email.toLowerCase().trim()]);
      
      return rows[0] || null;
    } catch (error) {
      console.error('Error in findByEmail:', error);
      throw error;
    }
  }

  // ✅ Find customer by username (JOIN user + customer)
  static async findByUsername(username) {
    try {
      const [rows] = await db.query(`
        SELECT 
          u.user_id,
          u.username,
          u.password_hash,
          u.email,
          u.status,
          u.last_login,
          c.customer_id,
          c.customer_name,
          c.phone_number,
          c.address,
          c.skin_type,
          c.allergies,
          c.created_at,
          c.updated_at
        FROM user u
        LEFT JOIN customer c ON u.user_id = c.user_id
        WHERE u.username = ?
      `, [username.trim()]);
      
      return rows[0] || null;
    } catch (error) {
      console.error('Error in findByUsername:', error);
      throw error;
    }
  }

  // ✅ Find customer by ID
  static async findById(customerId) {
    try {
      const [rows] = await db.query(`
        SELECT 
          u.user_id,
          u.username,
          u.email,
          u.status,
          u.last_login,
          c.customer_id,
          c.customer_name,
          c.phone_number,
          c.address,
          c.skin_type,
          c.allergies,
          c.created_at,
          c.updated_at
        FROM customer c
        LEFT JOIN user u ON c.user_id = u.user_id
        WHERE c.customer_id = ?
      `, [customerId]);
      
      return rows[0] || null;
    } catch (error) {
      console.error('Error in findById:', error);
      throw error;
    }
  }

  // ✅ Check if email exists (user table)
  static async checkExisting(email) {
    try {
      const [rows] = await db.query(
        'SELECT user_id FROM user WHERE email = ?',
        [email.toLowerCase().trim()]
      );
      return rows;
    } catch (error) {
      console.error('Error in checkExisting:', error);
      throw error;
    }
  }

  // ✅ Check if username exists (user table) - FIXED
  static async checkUsername(username) {
    try {
      console.log('🔍 Checking username:', username);
      const [rows] = await db.query(
        'SELECT user_id FROM user WHERE username = ?',  // ✅ user table မှာရှာပါ
        [username.trim()]
      );
      console.log('📦 Username check result:', rows);
      return rows;
    } catch (error) {
      console.error('Error in checkUsername:', error);
      throw error;
    }
  }

  // ✅ Create new customer (with user)
  static async create(customerData) {
    const { 
      customer_name, 
      email, 
      phone_number, 
      address, 
      username, 
      password,
      skin_type, 
      allergies 
    } = customerData;

    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      // 1. Insert into user table
      const [userResult] = await connection.query(`
        INSERT INTO user (username, password_hash, email, status, role_id) 
        VALUES (?, ?, ?, 'active', 2)
      `, [username, password, email]);

      const userId = userResult.insertId;

      // 2. Insert into customer table
      const [customerResult] = await connection.query(`
        INSERT INTO customer (user_id, customer_name, email, phone_number, address, skin_type, allergies) 
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [userId, customer_name, email, phone_number || null, address || null, skin_type || null, allergies || null]);

      await connection.commit();

      return customerResult.insertId;

    } catch (error) {
      await connection.rollback();
      console.error('Error in create:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  // ✅ Update customer
  static async update(customerId, customerData) {
    const { 
      customer_name, 
      phone_number, 
      address, 
      skin_type, 
      allergies 
    } = customerData;

    try {
      const updates = [];
      const values = [];

      if (customer_name !== undefined) {
        updates.push('customer_name = ?');
        values.push(customer_name);
      }
      if (phone_number !== undefined) {
        updates.push('phone_number = ?');
        values.push(phone_number);
      }
      if (address !== undefined) {
        updates.push('address = ?');
        values.push(address);
      }
      if (skin_type !== undefined) {
        updates.push('skin_type = ?');
        values.push(skin_type);
      }
      if (allergies !== undefined) {
        updates.push('allergies = ?');
        values.push(allergies);
      }

      if (updates.length === 0) {
        return 0;
      }

      values.push(customerId);

      const [result] = await db.query(
        `UPDATE customer SET ${updates.join(', ')}, updated_at = NOW() WHERE customer_id = ?`,
        values
      );
      
      return result.affectedRows;
    } catch (error) {
      console.error('Error in update:', error);
      throw error;
    }
  }

  // ✅ Update last login
  static async updateLastLogin(userId) {
    try {
      await db.query(
        'UPDATE user SET last_login = NOW() WHERE user_id = ?',
        [userId]
      );
    } catch (error) {
      console.error('Error in updateLastLogin:', error);
      throw error;
    }
  }

  // ✅ Get customer stats
  static async getStats(customerId) {
    try {
      const [stats] = await db.query(`
        SELECT 
          COUNT(*) as order_count,
          COALESCE(SUM(total_amount), 0) as total_spent
        FROM \`order\`
        WHERE customer_id = ? AND order_status != 'cancelled'
      `, [customerId]);
      
      return stats[0] || { order_count: 0, total_spent: 0 };
    } catch (error) {
      console.error('Error in getStats:', error);
      return { order_count: 0, total_spent: 0 };
    }
  }
  
}


module.exports = CustomerModel;