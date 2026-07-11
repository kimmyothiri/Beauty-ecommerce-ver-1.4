// src/controllers/admin/AdminController.js
const AdminModel = require('../../models/AdminModel');
const OrderModel = require('../../models/OrderModel');
const ProductModel = require('../../models/ProductModel');
const CustomerModel = require('../../models/CustomerModel');
const SupplierModel = require('../../models/SupplierModel');
const InventoryModel = require('../../models/InventoryModel');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'beauty-secret-key-2024';

class AdminController {
  // ============================================================
  // ✅ ADMIN LOGIN
  // ============================================================
  static async login(req, res) {
    try {
      const { email, password } = req.body;
      
      const admin = await AdminModel.findByEmail(email);
      
      if (!admin) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      if (password !== 'admin123') {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      const token = jwt.sign(
        { id: admin.id, email: admin.email, name: admin.name },
        JWT_SECRET,
        { expiresIn: '24h' }
      );
      
      res.json({
        success: true,
        token,
        admin: {
          id: admin.id,
          name: admin.name,
          email: admin.email
        }
      });
    } catch (error) {
      console.error('Admin login error:', error);
      res.status(500).json({ message: error.message });
    }
  }

  // ============================================================
  // ✅ DASHBOARD SALES DATA
  // ============================================================
  static async getSales(req, res) {
    try {
      const { range, date, month, year } = req.query;
      const today = new Date();
      let startDate, endDate, labelFormat;

      if (range === 'daily') {
        const targetDate = date ? new Date(date) : today;
        startDate = new Date(targetDate);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(targetDate);
        endDate.setHours(23, 59, 59, 999);
        labelFormat = '%H:00';
      } else if (range === 'monthly') {
        if (month) {
          const [year, monthNum] = month.split('-');
          startDate = new Date(parseInt(year), parseInt(monthNum) - 1, 1);
          endDate = new Date(parseInt(year), parseInt(monthNum), 0);
        } else {
          startDate = new Date(today.getFullYear(), today.getMonth(), 1);
          endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        }
        labelFormat = '%d';
      } else {
        const targetYear = year ? parseInt(year) : today.getFullYear();
        startDate = new Date(targetYear, 0, 1);
        endDate = new Date(targetYear, 11, 31);
        labelFormat = '%b';
      }

      const [sales, totals, topProducts, recentOrders, topProduct] = await Promise.all([
        OrderModel.getSalesData(startDate, endDate, labelFormat),
        OrderModel.getTotals(startDate, endDate),
        OrderModel.getTopProducts(startDate, endDate, 5),
        OrderModel.getRecentOrders(startDate, endDate, 5),
        OrderModel.getTopSellingProduct(startDate, endDate)
      ]);

      const labels = sales.map(s => s.label || '');
      const values = sales.map(s => Number(s.total) || 0);

      let growth = 0;
      if (range !== 'daily' && values.length > 1) {
        const prevValues = values.slice(0, -1);
        const currentValue = values[values.length - 1] || 0;
        const prevTotal = prevValues.reduce((a, b) => a + b, 0) || 1;
        growth = ((currentValue - prevTotal / prevValues.length) / (prevTotal / prevValues.length)) * 100;
      }

      const summaryData = totals || {};
      const totalRevenue = Number(summaryData.total_sales) || 0;
      const totalOrders = Number(summaryData.total_orders) || 0;
      const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      res.json({
        success: true,
        data: {
          [range]: {
            labels: labels.length > 0 ? labels : ['No Data'],
            values: values.length > 0 ? values : [0],
            total: totalRevenue,
            orders: totalOrders,
            average: avgOrderValue,
            growth: growth || 0
          },
          topProducts: topProducts.map(p => ({
            ...p,
            revenue: Number(p.revenue) || 0,
            total_sold: Number(p.total_sold) || 0
          })),
          recentOrders: recentOrders.map(o => ({
            ...o,
            total_amount: Number(o.total_amount) || 0
          })),
          summary: {
            total_revenue: totalRevenue,
            total_orders: totalOrders,
            average_order_value: avgOrderValue,
            top_selling_product: topProduct?.product_name || 'N/A',
            total_products_sold: Number(summaryData.total_products_sold) || 0
          }
        }
      });
    } catch (error) {
      console.error('Error getting sales data:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ GET PRODUCTS - FIXED WITH BRAND FILTER
  // ============================================================
  static async getProducts(req, res) {
    try {
        const db = require('../../config/db');
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || '';
        const status = req.query.status || '';
        const brandId = req.query.brand_id || '';
        const offset = (page - 1) * limit;

        let whereClause = '';
        let params = [];

        // Search
        if (search && search.trim()) {
            whereClause = `WHERE (p.product_name LIKE ? OR p.description LIKE ? OR b.brand_name LIKE ?)`;
            const searchTerm = `%${search.trim()}%`;
            params = [searchTerm, searchTerm, searchTerm];
        }

        // Brand filter - Check if brand exists
        if (brandId) {
            console.log('🔍 Filtering by brand_id:', brandId);
            const [brandCheck] = await db.query('SELECT brand_id FROM brand WHERE brand_id = ?', [parseInt(brandId)]);
            if (brandCheck.length === 0) {
                console.log('⚠️ Brand ID not found:', brandId);
                return res.json({ 
                    success: true, 
                    products: [],
                    total: 0,
                    page,
                    limit,
                    totalPages: 0,
                    message: 'Brand not found'
                });
            }
            
            if (whereClause) {
                whereClause += ` AND p.brand_id = ?`;
            } else {
                whereClause = `WHERE p.brand_id = ?`;
            }
            params.push(parseInt(brandId));
        }

        // Status filter
        if (status === 'active') {
            whereClause = whereClause ? `${whereClause} AND p.is_active = 1` : `WHERE p.is_active = 1`;
        } else if (status === 'inactive') {
            whereClause = whereClause ? `${whereClause} AND p.is_active = 0` : `WHERE p.is_active = 0`;
        }

        // Get total count
        let countSql = `
            SELECT COUNT(*) as total 
            FROM product p
            LEFT JOIN brand b ON p.brand_id = b.brand_id
        `;
        
        if (whereClause) {
            countSql += ` ${whereClause}`;
        }
        
        const [countResult] = await db.query(countSql, params);
        const total = countResult[0]?.total || 0;

        // Get products
        let productsSql = `
            SELECT 
                p.*,
                b.brand_name,
                s.supplier_name,
                pi.image_url
            FROM product p
            LEFT JOIN brand b ON p.brand_id = b.brand_id
            LEFT JOIN supplier s ON p.supplier_id = s.supplier_id
            LEFT JOIN product_image pi ON p.product_id = pi.product_id AND pi.is_primary = 1
        `;
        
        if (whereClause) {
            productsSql += ` ${whereClause}`;
        }
        
        productsSql += ` ORDER BY p.created_at DESC LIMIT ? OFFSET ?`;
        
        const [products] = await db.query(productsSql, [...params, limit, offset]);

        // Get categories separately
        const productIds = products.map(p => p.product_id);
        let categoryMap = {};
        
        if (productIds.length > 0) {
            const placeholders = productIds.map(() => '?').join(',');
            const [categoryResults] = await db.query(`
                SELECT 
                    pc.product_id,
                    GROUP_CONCAT(DISTINCT c.category_id) as category_ids,
                    GROUP_CONCAT(DISTINCT c.category_name SEPARATOR ', ') as category_names
                FROM product_category pc
                LEFT JOIN category c ON pc.category_id = c.category_id
                WHERE pc.product_id IN (${placeholders})
                GROUP BY pc.product_id
            `, productIds);
            
            categoryResults.forEach(row => {
                categoryMap[row.product_id] = {
                    category_ids: row.category_ids || '',
                    category_names: row.category_names || ''
                };
            });
        }

        // Get variations
        let variations = [];
        if (productIds.length > 0) {
            const placeholders = productIds.map(() => '?').join(',');
            const [variationResults] = await db.query(`
                SELECT * FROM product_variation 
                WHERE product_id IN (${placeholders})
            `, productIds);
            variations = variationResults;
        }

        // Combine products with their categories and variations
        const productsWithDetails = products.map(product => {
            const categories = categoryMap[product.product_id] || { category_ids: '', category_names: '' };
            return {
                ...product,
                category_ids: categories.category_ids ? categories.category_ids.split(',').map(Number) : [],
                category_names: categories.category_names || '',
                variations: variations.filter(v => v.product_id === product.product_id)
            };
        });

        res.json({ 
            success: true, 
            products: productsWithDetails,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        });
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ DELETE PRODUCT
  // ============================================================
  static async deleteProduct(req, res) {
    try {
      const { id } = req.params;
      const deleted = await ProductModel.softDelete(id);
      
      if (deleted === 0) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }
      
      res.json({ success: true, message: 'Product deleted successfully' });
    } catch (error) {
      console.error('Error deleting product:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ GET CUSTOMERS
  // ============================================================
  static async getCustomers(req, res) {
    try {
        const db = require('../../config/db');
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || '';
        const offset = (page - 1) * limit;

        let whereClause = '';
        let params = [];

        if (search) {
            whereClause = `WHERE c.customer_name LIKE ? OR c.email LIKE ? OR c.phone_number LIKE ?`;
            params = [`%${search}%`, `%${search}%`, `%${search}%`];
        }

        const [countResult] = await db.query(`
            SELECT COUNT(*) as total FROM Customer c ${whereClause}
        `, params);

        const total = countResult[0]?.total || 0;

        const [customers] = await db.query(`
            SELECT 
                c.customer_id,
                c.customer_name,
                c.email,
                c.phone_number,
                c.address,
                c.skin_type,
                c.allergies,
                c.user_id,
                c.created_at,
                c.updated_at,
                COUNT(DISTINCT o.order_id) as order_count,
                COALESCE(SUM(o.total_amount), 0) as total_spent
            FROM Customer c
            LEFT JOIN \`Order\` o ON c.customer_id = o.customer_id 
                AND o.order_status != 'cancelled'
            ${whereClause}
            GROUP BY c.customer_id
            ORDER BY c.created_at DESC
            LIMIT ? OFFSET ?
        `, [...params, limit, offset]);

        res.json({ 
            success: true, 
            customers,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        });
    } catch (error) {
        console.error('Error fetching customers:', error);
        res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ GET CUSTOMER BY ID
  // ============================================================
  static async getCustomerById(req, res) {
    try {
      const { id } = req.params;
      const db = require('../../config/db');
      
      const [customers] = await db.query(`
        SELECT 
          c.customer_id,
          c.customer_name,
          c.email,
          c.phone_number,
          c.address,
          c.skin_type,
          c.allergies,
          c.user_id,
          c.created_at,
          c.updated_at,
          COUNT(DISTINCT o.order_id) as order_count,
          COALESCE(SUM(o.total_amount), 0) as total_spent
        FROM Customer c
        LEFT JOIN \`Order\` o ON c.customer_id = o.customer_id 
          AND o.order_status != 'cancelled'
        WHERE c.customer_id = ?
        GROUP BY c.customer_id
      `, [id]);
      
      if (customers.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: 'Customer not found' 
        });
      }
      
      res.json({ success: true, customer: customers[0] });
    } catch (error) {
      console.error('Error fetching customer:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message 
      });
    }
  }

  // ============================================================
  // ✅ CREATE CUSTOMER
  // ============================================================
  static async createCustomer(req, res) {
    try {
      const { 
        customer_name, 
        email, 
        phone_number, 
        address, 
        username, 
        password, 
        skin_type, 
        allergies 
      } = req.body;

      const db = require('../../config/db');

      const [existingCustomer] = await db.query(
        'SELECT customer_id FROM Customer WHERE email = ?',
        [email]
      );
      
      if (existingCustomer.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Email already exists'
        });
      }

      const [existingUser] = await db.query(
        'SELECT user_id FROM User WHERE username = ? OR email = ?',
        [username, email]
      );

      let userId;
      if (existingUser.length === 0) {
        const hashedPassword = await bcrypt.hash(password, 10);
        const [newUser] = await db.query(
          `INSERT INTO User (username, password_hash, email, role_id, status, created_at) 
           VALUES (?, ?, ?, 2, 'active', NOW())`,
          [username, hashedPassword, email]
        );
        userId = newUser.insertId;
      } else {
        userId = existingUser[0].user_id;
      }
      
      const [result] = await db.query(
        `INSERT INTO Customer 
         (customer_name, email, phone_number, address, skin_type, allergies, user_id, created_at, updated_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [customer_name, email, phone_number, address, skin_type, allergies, userId]
      );
      
      res.json({ 
        success: true, 
        customer_id: result.insertId, 
        message: 'Customer created successfully' 
      });
    } catch (error) {
      console.error('Error creating customer:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message 
      });
    }
  }

  // ============================================================
  // ✅ UPDATE CUSTOMER
  // ============================================================
  static async updateCustomer(req, res) {
    try {
      const { id } = req.params;
      const { 
        customer_name, 
        email, 
        phone_number, 
        address, 
        skin_type, 
        allergies
      } = req.body;
      
      const db = require('../../config/db');
      
      const [existing] = await db.query(
        'SELECT customer_id, user_id FROM Customer WHERE customer_id = ?',
        [id]
      );
      
      if (existing.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: 'Customer not found' 
        });
      }
      
      await db.query(
        `UPDATE Customer 
         SET customer_name = ?,
             email = ?,
             phone_number = ?,
             address = ?,
             skin_type = ?,
             allergies = ?,
             updated_at = NOW()
         WHERE customer_id = ?`,
        [customer_name, email, phone_number, address, skin_type, allergies, id]
      );
      
      await db.query(
        `UPDATE User SET email = ? WHERE user_id = ?`,
        [email, existing[0].user_id]
      );
      
      res.json({ success: true, message: 'Customer updated successfully' });
    } catch (error) {
      console.error('Error updating customer:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message 
      });
    }
  }

  // ============================================================
  // ✅ DELETE CUSTOMER
  // ============================================================
  static async deleteCustomer(req, res) {
    try {
      const { id } = req.params;
      const db = require('../../config/db');
      
      const [existing] = await db.query(
        'SELECT customer_id, user_id FROM Customer WHERE customer_id = ?',
        [id]
      );
      
      if (existing.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: 'Customer not found' 
        });
      }
      
      const [orders] = await db.query(
        'SELECT COUNT(*) as count FROM `Order` WHERE customer_id = ?',
        [id]
      );
      
      if (orders[0].count > 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Cannot delete customer with existing orders. Deactivate instead.' 
        });
      }
      
      await db.query(
        'DELETE FROM Customer WHERE customer_id = ?',
        [id]
      );
      
      await db.query(
        'DELETE FROM User WHERE user_id = ?',
        [existing[0].user_id]
      );
      
      res.json({ success: true, message: 'Customer deleted successfully' });
    } catch (error) {
      console.error('Error deleting customer:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message 
      });
    }
  }

  // ============================================================
  // ✅ GET SUPPLIERS
  // ============================================================
  static async getSuppliers(req, res) {
    try {
      const db = require('../../config/db');
      const [suppliers] = await db.query(`
        SELECT 
          supplier_id, 
          supplier_name, 
          contact_number, 
          email, 
          address 
        FROM Supplier 
        ORDER BY supplier_name ASC
      `);
      res.json({ success: true, suppliers });
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ CREATE SUPPLIER
  // ============================================================
  static async createSupplier(req, res) {
    try {
      const { supplier_name, contact_number, email, address } = req.body;
      const db = require('../../config/db');
      
      if (!supplier_name) {
        return res.status(400).json({ success: false, message: 'Supplier name is required' });
      }
      
      const [result] = await db.query(
        `INSERT INTO Supplier (supplier_name, contact_number, email, address) 
         VALUES (?, ?, ?, ?)`,
        [supplier_name, contact_number || null, email || null, address || null]
      );
      
      res.json({ 
        success: true, 
        supplier_id: result.insertId, 
        message: 'Supplier created successfully' 
      });
    } catch (error) {
      console.error('Error creating supplier:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ GET BRANDS - FIXED
  // ============================================================
  static async getBrands(req, res) {
    try {
        const db = require('../../config/db');
        const [brands] = await db.query(`
            SELECT 
                b.brand_id,
                b.brand_name,
                COUNT(DISTINCT p.product_id) as product_count
            FROM brand b
            LEFT JOIN product p ON b.brand_id = p.brand_id AND p.is_active = 1
            GROUP BY b.brand_id
            ORDER BY b.brand_name ASC
        `);
        res.json({ success: true, brands });
    } catch (error) {
        console.error('Error fetching brands:', error);
        res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ CREATE BRAND
  // ============================================================
  static async createBrand(req, res) {
    try {
      const { brand_name, description } = req.body;
      const db = require('../../config/db');
      
      if (!brand_name) {
        return res.status(400).json({ success: false, message: 'Brand name is required' });
      }
      
      const [result] = await db.query(
        'INSERT INTO Brand (brand_name, description) VALUES (?, ?)',
        [brand_name, description || null]
      );
      
      res.json({ 
        success: true, 
        brand_id: result.insertId, 
        message: 'Brand created successfully' 
      });
    } catch (error) {
      console.error('Error creating brand:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ GET PRODUCT IMAGES
  // ============================================================
  static async getProductImages(req, res) {
    try {
      const { id } = req.params;
      const db = require('../../config/db');
      
      const [images] = await db.query(
        'SELECT * FROM Product_Image WHERE product_id = ? ORDER BY is_primary DESC, image_id ASC',
        [id]
      );
      
      res.json({ success: true, images });
    } catch (error) {
      console.error('Error fetching product images:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ GET PRODUCT VARIATIONS - FIXED
  // ============================================================
// src/controllers/admin/AdminController.js

// ============================================================
// ✅ PRODUCT VARIATIONS - FIXED (removed is_active)
// ============================================================
static async getProductVariations(req, res) {
  try {
    const { id } = req.params;
    const db = require('../../config/db');
    
    const [variations] = await db.query(`
      SELECT 
        pv.variant_id,
        pv.size,
        pv.color,
        pv.shape,
        pv.price,
        COALESCE(i.quantity_in_stock, 0) as quantity_in_stock,
        i.reorder_level
      FROM product_variation pv
      LEFT JOIN inventory i ON pv.variant_id = i.variant_id
      WHERE pv.product_id = ?
      ORDER BY pv.variant_id ASC
    `, [id]);
    
    res.json({ 
      success: true, 
      variations 
    });
  } catch (error) {
    console.error('❌ Error fetching variations:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      variations: [] 
    });
  }
}

  // ============================================================
  // ✅ GET INVENTORY
  // ============================================================
  static async getInventory(req, res) {
    try {
        const db = require('../../config/db');
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || '';
        const offset = (page - 1) * limit;

        let whereClause = '';
        let params = [];

        if (search) {
            whereClause = `WHERE p.product_name LIKE ? OR pv.size LIKE ? OR pv.color LIKE ?`;
            params = [`%${search}%`, `%${search}%`, `%${search}%`];
        }

        const [countResult] = await db.query(`
            SELECT COUNT(*) as total FROM Inventory i
            JOIN Product_Variation pv ON i.variant_id = pv.variant_id
            JOIN Product p ON pv.product_id = p.product_id
            ${whereClause}
        `, params);
        const total = countResult[0]?.total || 0;

        const [inventory] = await db.query(`
            SELECT 
                i.*,
                pv.size,
                pv.color,
                pv.price,
                p.product_name,
                p.product_id
            FROM Inventory i
            JOIN Product_Variation pv ON i.variant_id = pv.variant_id
            JOIN Product p ON pv.product_id = p.product_id
            ${whereClause}
            ORDER BY i.last_updated DESC
            LIMIT ? OFFSET ?
        `, [...params, limit, offset]);

        res.json({ 
            success: true, 
            inventory,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        });
    } catch (error) {
        console.error('Error fetching inventory:', error);
        res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ UPDATE INVENTORY
  // ============================================================
  static async updateInventory(req, res) {
    try {
      const { id } = req.params;
      const { quantity } = req.body;

      const qty = parseInt(quantity);
      if (isNaN(qty) || qty <= 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Please enter a valid quantity (must be a positive number)' 
        });
      }

      const variantId = parseInt(id);
      if (isNaN(variantId) || variantId <= 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Invalid variant ID' 
        });
      }

      const variant = await InventoryModel.findByVariantId(variantId);
      if (!variant) {
        return res.status(404).json({ 
          success: false, 
          message: `Variant with ID ${variantId} not found` 
        });
      }

      const existing = await InventoryModel.getInventory(variantId);
      let newStock;

      if (!existing) {
        await InventoryModel.create(variantId, qty);
        newStock = qty;
      } else {
        const currentStock = existing.quantity_in_stock || 0;
        newStock = currentStock + qty;
        await InventoryModel.update(variantId, newStock);
      }

      res.json({
        success: true,
        message: 'Stock updated successfully',
        new_stock: newStock
      });
    } catch (error) {
      console.error('Error updating inventory:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ GET LOW STOCK ITEMS
  // ============================================================
  static async getLowStockItems(req, res) {
    try {
      const threshold = req.query.threshold || 10;
      const items = await InventoryModel.getLowStock(threshold);
      res.json({ success: true, items });
    } catch (error) {
      console.error('Error fetching low stock items:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ GET ORDERS - FIXED
  // ============================================================
  static async getOrders(req, res) {
    try {
      const db = require('../../config/db');
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const search = req.query.search || '';
      const status = req.query.status || '';
      const offset = (page - 1) * limit;

      let whereClause = '';
      let params = [];

      if (search && search.trim()) {
        whereClause = `WHERE (o.order_id LIKE ? OR c.customer_name LIKE ? OR c.email LIKE ?)`;
        const searchTerm = `%${search.trim()}%`;
        params = [searchTerm, searchTerm, searchTerm];
      }

      if (status) {
        if (whereClause) {
          whereClause += ` AND o.order_status = ?`;
        } else {
          whereClause = `WHERE o.order_status = ?`;
        }
        params.push(status);
      }

      const [countResult] = await db.query(`
          SELECT COUNT(*) as total FROM \`Order\` o
          LEFT JOIN Customer c ON o.customer_id = c.customer_id
          ${whereClause}
      `, params);
      
      const total = countResult[0]?.total || 0;

      const [orders] = await db.query(`
          SELECT 
              o.*,
              c.customer_name,
              c.email,
              c.phone_number,
              c.address
          FROM \`Order\` o
          LEFT JOIN Customer c ON o.customer_id = c.customer_id
          ${whereClause}
          ORDER BY o.created_at DESC
          LIMIT ? OFFSET ?
      `, [...params, limit, offset]);

      res.json({ 
          success: true, 
          orders,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit)
      });
    } catch (error) {
      console.error('Error fetching orders:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ GET PENDING ORDERS - FIXED
  // ============================================================
  static async getPendingOrders(req, res) {
    try {
      const db = require('../../config/db');
      
      const [orders] = await db.query(`
        SELECT 
          order_id,
          order_status as status,
          created_at
        FROM \`Order\`
        WHERE order_status IN ('pending', 'processing')
        ORDER BY created_at DESC
        LIMIT 50
      `);

      console.log(`📦 Found ${orders.length} pending/processing orders`);

      res.json({
        success: true,
        orders: orders || []
      });
    } catch (error) {
      console.error('Error fetching pending orders:', error);
      res.status(500).json({
        success: false,
        message: error.message,
        orders: []
      });
    }
  }

  // ============================================================
  // ✅ GET ORDER BY ID - FIXED
  // ============================================================
  static async getOrderById(req, res) {
    try {
      const { id } = req.params;
      const db = require('../../config/db');
      
      const [orders] = await db.query(`
        SELECT * FROM \`Order\` WHERE order_id = ?
      `, [id]);
      
      if (!orders || orders.length === 0) {
        return res.status(404).json({ success: false, message: 'Order not found' });
      }
      
      const order = orders[0];
      
      const [items] = await db.query(`
        SELECT * FROM order_item WHERE order_id = ?
      `, [id]);
      
      order.items = items;
      
      res.json({ success: true, order });
    } catch (error) {
      console.error('Error fetching order:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ UPDATE ORDER STATUS
  // ============================================================
  static async updateOrderStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      await OrderModel.updateStatus(id, status);
      
      res.json({ success: true, message: 'Order status updated' });
    } catch (error) {
      console.error('Error updating order:', error);
      res.status(500).json({ success: false, message: 'Failed to update order' });
    }
  }

  // ============================================================
  // ✅ PAYMENT MANAGEMENT
  // ============================================================
  static async confirmPayment(req, res) {
    try {
      const { orderId } = req.params;
      const { transaction_id, verified_by } = req.body;

      const order = await OrderModel.findById(orderId);
      
      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      await OrderModel.confirmPayment(orderId, transaction_id, verified_by);
      await OrderModel.createPayment(orderId, order.total_amount, transaction_id);

      res.json({
        success: true,
        message: 'Payment approved successfully'
      });
    } catch (error) {
      console.error('Error approving payment:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  static async rejectPayment(req, res) {
    try {
      const { orderId } = req.params;
      const { reason } = req.body;

      const order = await OrderModel.findById(orderId);
      
      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      await OrderModel.rejectPayment(orderId, reason);

      res.json({
        success: true,
        message: 'Payment rejected successfully'
      });
    } catch (error) {
      console.error('Error rejecting payment:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  static async updatePaymentStatus(req, res) {
    try {
      const { id } = req.params;
      const { payment_status } = req.body;

      await OrderModel.updatePaymentStatus(id, payment_status);

      res.json({
        success: true,
        message: `Payment status updated to ${payment_status}`
      });
    } catch (error) {
      console.error('Error updating payment status:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ============================================================
  // ✅ GET CATEGORIES - FIXED
  // ============================================================
  static async getCategories(req, res) {
    try {
      const db = require('../../config/db');
      const [categories] = await db.query(`
        SELECT category_id, category_name 
        FROM category 
        ORDER BY category_name ASC
      `);
      res.json({ 
        success: true, 
        categories 
      });
    } catch (error) {
      console.error('Error fetching categories:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message 
      });
    }
  }

  // ============================================================
  // ✅ CREATE CATEGORY
  // ============================================================
  static async createCategory(req, res) {
    try {
      const { category_name } = req.body;
      const db = require('../../config/db');
      
      if (!category_name || !category_name.trim()) {
        return res.status(400).json({ 
          success: false, 
          message: 'Category name is required' 
        });
      }
      
      const [result] = await db.query(
        'INSERT INTO category (category_name) VALUES (?)',
        [category_name.trim()]
      );
      
      res.json({ 
        success: true, 
        category_id: result.insertId, 
        message: 'Category created successfully' 
      });
    } catch (error) {
      console.error('Error creating category:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message 
      });
    }
  }

  // ============================================================
  // ✅ CREATE PRODUCT - FIXED
  // ============================================================
  static async createProduct(req, res) {
    try {
      const { 
        product_name, 
        price, 
        description, 
        brand_id, 
        supplier_id, 
        stock_quantity,
        is_active,
        image_url,
        variations = [],
        category_ids = []
      } = req.body;

      console.log('📦 Creating product:', { 
        product_name, 
        price,
        category_ids,
        variations_count: variations.length 
      });

      const db = require('../../config/db');
      const connection = await db.getConnection();
      await connection.beginTransaction();

      try {
        const [result] = await connection.query(
          `INSERT INTO product 
           (product_name, price, description, brand_id, supplier_id, is_active) 
           VALUES (?, ?, ?, ?, ?, ?)`,
          [product_name, price, description, brand_id || null, supplier_id || null, is_active ? 1 : 0]
        );
        
        const productId = result.insertId;

        if (category_ids && category_ids.length > 0) {
          const categoryValues = category_ids.map(category_id => [productId, category_id]);
          await connection.query(
            `INSERT INTO product_category (product_id, category_id) VALUES ?`,
            [categoryValues]
          );
          console.log(`✅ Linked ${category_ids.length} categories to product`);
        }

        if (image_url) {
          await connection.query(
            `INSERT INTO product_image (product_id, image_url, is_primary) VALUES (?, ?, ?)`,
            [productId, image_url, 1]
          );
        }

        const hasValidVariations = variations && variations.length > 0 && 
          variations.some(v => v.size || v.color || v.shape);

        if (hasValidVariations) {
          for (const variant of variations) {
            const variantPrice = parseFloat(variant.price) || parseFloat(price) || 0;
            const stockQty = parseInt(variant.stock_quantity) || parseInt(variant.stock) || 0;
            
            const [variantResult] = await connection.query(
              `INSERT INTO product_variation (product_id, size, color, shape, price) 
               VALUES (?, ?, ?, ?, ?)`,
              [productId, variant.size || null, variant.color || null, variant.shape || null, variantPrice]
            );
            
            await connection.query(
              `INSERT INTO inventory (variant_id, quantity_in_stock, reorder_level) 
               VALUES (?, ?, ?)`,
              [variantResult.insertId, stockQty, 10]
            );
          }
        } else {
          const [variantResult] = await connection.query(
            `INSERT INTO product_variation (product_id, price) VALUES (?, ?)`,
            [productId, price]
          );
          
          const stockQty = parseInt(stock_quantity) || 0;
          await connection.query(
            `INSERT INTO inventory (variant_id, quantity_in_stock, reorder_level) 
             VALUES (?, ?, ?)`,
            [variantResult.insertId, stockQty, 10]
          );
        }

        await connection.commit();
        
        res.json({ 
          success: true, 
          product_id: productId, 
          message: 'Product created successfully' 
        });
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    } catch (error) {
      console.error('Error creating product:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message,
        stack: error.stack 
      });
    }
  }

  // ============================================================
  // ✅ UPDATE PRODUCT - FIXED
  // ============================================================
  static async updateProduct(req, res) {
    try {
      const { id } = req.params;
      const { 
        product_name, 
        price, 
        description, 
        brand_id, 
        supplier_id, 
        is_active,
        image_url,
        variations = [],
        category_ids = []
      } = req.body;

      console.log('📝 Updating product:', { 
        id, 
        product_name, 
        category_ids,
        variations_count: variations.length 
      });

      const db = require('../../config/db');
      const connection = await db.getConnection();
      await connection.beginTransaction();

      try {
        await connection.query(
          `UPDATE product 
           SET product_name = ?, 
               price = ?, 
               description = ?, 
               brand_id = ?, 
               supplier_id = ?, 
               is_active = ?,
               updated_at = NOW() 
           WHERE product_id = ?`,
          [product_name, price, description, brand_id || null, supplier_id || null, is_active ? 1 : 0, id]
        );

        await connection.query(
          'DELETE FROM product_category WHERE product_id = ?',
          [id]
        );

        if (category_ids && category_ids.length > 0) {
          const categoryValues = category_ids.map(category_id => [id, category_id]);
          await connection.query(
            `INSERT INTO product_category (product_id, category_id) VALUES ?`,
            [categoryValues]
          );
          console.log(`✅ Updated ${category_ids.length} categories for product`);
        }

        if (image_url) {
          const [existing] = await connection.query(
            "SELECT image_id FROM product_image WHERE product_id = ? AND is_primary = 1",
            [id]
          );
          
          if (existing.length > 0) {
            await connection.query(
              "UPDATE product_image SET image_url = ? WHERE product_id = ? AND is_primary = 1",
              [image_url, id]
            );
          } else {
            await connection.query(
              "INSERT INTO product_image (product_id, image_url, is_primary) VALUES (?, ?, ?)",
              [id, image_url, 1]
            );
          }
        }

        const hasValidVariations = variations && variations.length > 0 && 
          variations.some(v => v.size || v.color || v.shape);

        if (hasValidVariations) {
          const [existingVariants] = await connection.query(
            'SELECT variant_id FROM product_variation WHERE product_id = ?',
            [id]
          );
          
          for (const variant of existingVariants) {
            await connection.query(
              'DELETE FROM inventory WHERE variant_id = ?',
              [variant.variant_id]
            );
          }
          
          await connection.query(
            'DELETE FROM product_variation WHERE product_id = ?',
            [id]
          );
          
          for (const variant of variations) {
            if (variant.size || variant.color || variant.shape) {
              const variantPrice = parseFloat(variant.price) || parseFloat(price) || 0;
              const stockQty = parseInt(variant.stock_quantity) || parseInt(variant.stock) || 0;
              
              const [variantResult] = await connection.query(
                `INSERT INTO product_variation (product_id, size, color, shape, price) 
                 VALUES (?, ?, ?, ?, ?)`,
                [id, variant.size || null, variant.color || null, variant.shape || null, variantPrice]
              );
              
              await connection.query(
                `INSERT INTO inventory (variant_id, quantity_in_stock, reorder_level) 
                 VALUES (?, ?, ?)`,
                [variantResult.insertId, stockQty, 10]
              );
            }
          }
        } else {
          const [existingVariants] = await connection.query(
            'SELECT variant_id FROM product_variation WHERE product_id = ?',
            [id]
          );
          
          if (existingVariants.length === 0) {
            const [variantResult] = await connection.query(
              `INSERT INTO product_variation (product_id, price) VALUES (?, ?)`,
              [id, price]
            );
            await connection.query(
              `INSERT INTO inventory (variant_id, quantity_in_stock, reorder_level) 
               VALUES (?, ?, ?)`,
              [variantResult.insertId, 0, 10]
            );
          }
        }

        await connection.commit();
        
        res.json({ 
          success: true, 
          message: 'Product updated successfully' 
        });
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    } catch (error) {
      console.error('Error updating product:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message,
        stack: error.stack 
      });
    }
  }
// getproduct by id

static async getProductById(req, res) {
  try {
    const { id } = req.params;
    const db = require('../../config/db');
    
    const [products] = await db.query(`
      SELECT 
        p.*,
        b.brand_name,
        s.supplier_name,
        GROUP_CONCAT(DISTINCT c.category_id) as category_ids,
        GROUP_CONCAT(DISTINCT c.category_name SEPARATOR ', ') as category_names
      FROM product p
      LEFT JOIN brand b ON p.brand_id = b.brand_id
      LEFT JOIN supplier s ON p.supplier_id = s.supplier_id
      LEFT JOIN product_category pc ON p.product_id = pc.product_id
      LEFT JOIN category c ON pc.category_id = c.category_id
      WHERE p.product_id = ?
      GROUP BY p.product_id
    `, [id]);
    
    if (products.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Product not found' 
      });
    }
    
    const product = products[0];
    
    const [images] = await db.query(`
      SELECT * FROM product_image WHERE product_id = ? ORDER BY is_primary DESC
    `, [id]);
    
    // ✅ FIXED: Removed pv.is_active
    const [variations] = await db.query(`
      SELECT 
        pv.*,
        COALESCE(i.quantity_in_stock, 0) as stock_quantity
      FROM product_variation pv
      LEFT JOIN inventory i ON pv.variant_id = i.variant_id
      WHERE pv.product_id = ?
    `, [id]);
    
    res.json({ 
      success: true, 
      product: {
        ...product,
        category_ids: product.category_ids ? product.category_ids.split(',').map(Number) : [],
        images,
        variations
      }
    });
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
}
  
}

module.exports = AdminController;