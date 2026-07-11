const db = require('../config/db');

class ProductModel {
  static async findAll(onlyActive = true) {
    const query = `
      SELECT 
        p.product_id,
        p.product_name,
        p.price,
        p.expiry_date,
        p.description,
        p.is_active,
        p.created_at,
        b.brand_id,
        b.brand_name,
        s.supplier_id,
        s.supplier_name,
        (SELECT image_url FROM Product_Image WHERE product_id = p.product_id AND is_primary = 1 LIMIT 1) as image_url,
        COALESCE(
          (SELECT SUM(i.quantity_in_stock) 
           FROM Product_Variation pv 
           LEFT JOIN Inventory i ON pv.variant_id = i.variant_id 
           WHERE pv.product_id = p.product_id), 0
        ) as stock_quantity,
        -- ✅ Add review data
        COALESCE(
          (SELECT AVG(r.rating) 
           FROM Product_Variation pv2 
           LEFT JOIN review r ON pv2.variant_id = r.variant_id 
           WHERE pv2.product_id = p.product_id), 0
        ) as rating,
        COALESCE(
          (SELECT COUNT(r.review_id) 
           FROM Product_Variation pv2 
           LEFT JOIN review r ON pv2.variant_id = r.variant_id 
           WHERE pv2.product_id = p.product_id), 0
        ) as review_count
      FROM Product p
      LEFT JOIN Brand b ON p.brand_id = b.brand_id
      LEFT JOIN Supplier s ON p.supplier_id = s.supplier_id
      ${onlyActive ? 'WHERE p.is_active = 1' : ''}
      ORDER BY p.created_at DESC
    `;
    const [rows] = await db.query(query);
    return rows;
  }

  static async findById(productId) {
    const [rows] = await db.query(`
      SELECT 
        p.product_id,
        p.product_name,
        p.price,
        p.expiry_date,
        p.description,
        p.is_active,
        p.created_at,
        b.brand_id,
        b.brand_name,
        s.supplier_id,
        s.supplier_name,
        COALESCE(
          (SELECT SUM(i.quantity_in_stock) 
           FROM Product_Variation pv 
           LEFT JOIN Inventory i ON pv.variant_id = i.variant_id 
           WHERE pv.product_id = p.product_id), 0
        ) as total_stock,
        -- ✅ Add review data
        COALESCE(
          (SELECT AVG(r.rating) 
           FROM Product_Variation pv2 
           LEFT JOIN review r ON pv2.variant_id = r.variant_id 
           WHERE pv2.product_id = p.product_id), 0
        ) as average_rating,
        COALESCE(
          (SELECT COUNT(r.review_id) 
           FROM Product_Variation pv2 
           LEFT JOIN review r ON pv2.variant_id = r.variant_id 
           WHERE pv2.product_id = p.product_id), 0
        ) as total_reviews
      FROM Product p
      LEFT JOIN Brand b ON p.brand_id = b.brand_id
      LEFT JOIN Supplier s ON p.supplier_id = s.supplier_id
      WHERE p.product_id = ? AND p.is_active = 1
    `, [productId]);
    return rows[0] || null;
  }

  static async create(data) {
    const { product_name, supplier_id, brand_id, price, expiry_date, description, is_active = 1, stock_quantity = 0 } = data;
    
    // 1. Insert product
    const [result] = await db.query(
        `INSERT INTO Product 
         (product_name, supplier_id, brand_id, price, expiry_date, description, is_active) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [product_name, supplier_id || null, brand_id || null, price, expiry_date || null, description || null, is_active]
    );
    
    const productId = result.insertId;
    
    // 2. Create default variation with inventory
    const [variant] = await db.query(
        `INSERT INTO Product_Variation (product_id, price) VALUES (?, ?)`,
        [productId, price]
    );
    
    const stockQty = parseInt(stock_quantity) || 0;
    await db.query(
        `INSERT INTO Inventory (variant_id, quantity_in_stock, reorder_level) VALUES (?, ?, ?)`,
        [variant.insertId, stockQty, 10]
    );
    
    console.log(`✅ Product ${productId} created with stock: ${stockQty}`);
    
    return productId;
  }

  static async update(productId, data) {
    const { product_name, supplier_id, brand_id, price, expiry_date, description, is_active } = data;
    const [result] = await db.query(
      `UPDATE Product 
       SET product_name = ?, 
           supplier_id = ?, 
           brand_id = ?, 
           price = ?, 
           expiry_date = ?, 
           description = ?,
           is_active = ?,
           updated_at = NOW()
       WHERE product_id = ?`,
      [product_name, supplier_id || null, brand_id || null, price, expiry_date || null, description || null, is_active, productId]
    );
    return result.affectedRows;
  }

  static async softDelete(productId) {
    const [result] = await db.query(
      `UPDATE Product SET is_active = 0, updated_at = NOW() WHERE product_id = ?`,
      [productId]
    );
    return result.affectedRows;
  }

  static async search(keyword) {
    const [rows] = await db.query(`
      SELECT 
        p.product_id,
        p.product_name,
        p.price,
        p.description,
        b.brand_name,
        (SELECT image_url FROM Product_Image WHERE product_id = p.product_id AND is_primary = 1 LIMIT 1) as image_url,
        COALESCE(
          (SELECT SUM(i.quantity_in_stock) 
           FROM Product_Variation pv 
           LEFT JOIN Inventory i ON pv.variant_id = i.variant_id 
           WHERE pv.product_id = p.product_id), 0
        ) as stock_quantity,
        -- ✅ Add review data
        COALESCE(
          (SELECT AVG(r.rating) 
           FROM Product_Variation pv2 
           LEFT JOIN review r ON pv2.variant_id = r.variant_id 
           WHERE pv2.product_id = p.product_id), 0
        ) as rating,
        COALESCE(
          (SELECT COUNT(r.review_id) 
           FROM Product_Variation pv2 
           LEFT JOIN review r ON pv2.variant_id = r.variant_id 
           WHERE pv2.product_id = p.product_id), 0
        ) as review_count
      FROM Product p
      LEFT JOIN Brand b ON p.brand_id = b.brand_id
      WHERE p.is_active = 1 
        AND (p.product_name LIKE ? OR p.description LIKE ? OR b.brand_name LIKE ?)
      ORDER BY 
        CASE 
          WHEN p.product_name LIKE ? THEN 1
          WHEN b.brand_name LIKE ? THEN 2
          ELSE 3
        END
    `, [`%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`]);
    return rows;
  }

  static async getVariations(productId) {
    const [rows] = await db.query(`
      SELECT 
        pv.*,
        COALESCE(i.quantity_in_stock, 0) as quantity_in_stock,
        i.reorder_level,
        -- ✅ Add review data per variation
        COALESCE(
          (SELECT AVG(r.rating) FROM review r WHERE r.variant_id = pv.variant_id), 0
        ) as average_rating,
        COALESCE(
          (SELECT COUNT(r.review_id) FROM review r WHERE r.variant_id = pv.variant_id), 0
        ) as total_reviews
      FROM Product_Variation pv
      LEFT JOIN Inventory i ON pv.variant_id = i.variant_id
      WHERE pv.product_id = ?
    `, [productId]);
    return rows;
  }

  static async getImages(productId) {
    const [rows] = await db.query(`
      SELECT * FROM Product_Image WHERE product_id = ? ORDER BY is_primary DESC
    `, [productId]);
    return rows;
  }

  static async getCategories(productId) {
    const [rows] = await db.query(`
      SELECT c.* FROM Category c
      JOIN Product_Category pc ON c.category_id = pc.category_id
      WHERE pc.product_id = ?
    `, [productId]);
    return rows;
  }

  static async addImage(productId, imageUrl, isPrimary = 0) {
    const [result] = await db.query(
      'INSERT INTO Product_Image (product_id, image_url, is_primary) VALUES (?, ?, ?)',
      [productId, imageUrl, isPrimary]
    );
    return result.insertId;
  }

  static async updateImage(imageId, imageUrl) {
    await db.query(
      'UPDATE Product_Image SET image_url = ? WHERE image_id = ?',
      [imageUrl, imageId]
    );
  }

  static async deleteImage(imageId) {
    const [image] = await db.query(
      'SELECT product_id, is_primary FROM Product_Image WHERE image_id = ?',
      [imageId]
    );
    
    if (image.length === 0) return null;
    
    await db.query('DELETE FROM Product_Image WHERE image_id = ?', [imageId]);
    
    // If deleted image was primary, set another as primary
    if (image[0].is_primary === 1) {
      const [remaining] = await db.query(
        'SELECT image_id FROM Product_Image WHERE product_id = ? ORDER BY image_id ASC LIMIT 1',
        [image[0].product_id]
      );
      
      if (remaining.length > 0) {
        await db.query(
          'UPDATE Product_Image SET is_primary = 1 WHERE image_id = ?',
          [remaining[0].image_id]
        );
      }
    }
    
    return image[0];
  }

  static async setPrimaryImage(imageId) {
    const [image] = await db.query(
      'SELECT product_id FROM Product_Image WHERE image_id = ?',
      [imageId]
    );
    
    if (image.length === 0) return null;
    
    await db.query(
      'UPDATE Product_Image SET is_primary = 0 WHERE product_id = ?',
      [image[0].product_id]
    );
    
    await db.query(
      'UPDATE Product_Image SET is_primary = 1 WHERE image_id = ?',
      [imageId]
    );
    
    return image[0];
  }

  static async addVariation(productId, { size, color, price, stock = 0 }) {
    const [result] = await db.query(
        `INSERT INTO Product_Variation (product_id, size, color, price) 
         VALUES (?, ?, ?, ?)`,
        [productId, size || null, color || null, price]
    );
    const variantId = result.insertId;
    
    const stockQty = parseInt(stock) || 0;
    await db.query(
        `INSERT INTO Inventory (variant_id, quantity_in_stock, reorder_level) 
         VALUES (?, ?, ?)`,
        [variantId, stockQty, 10]
    );
    
    console.log(`✅ Variation ${variantId} created with stock: ${stockQty}`);
    
    return variantId;
  }

  static async addVariations(productId, variations) {
    const results = [];
    for (const variant of variations) {
      const variantId = await this.addVariation(productId, variant);
      results.push(variantId);
    }
    return results;
  }

  static async addInventory(variantId, quantity, reorderLevel = 10) {
    const [result] = await db.query(
      'INSERT INTO Inventory (variant_id, quantity_in_stock, reorder_level) VALUES (?, ?, ?)',
      [variantId, quantity, reorderLevel]
    );
    return result.insertId;
  }

  static async updateStock(productId, quantity) {
    // Find the first variant for this product
    const [variants] = await db.query(
      "SELECT variant_id FROM Product_Variation WHERE product_id = ? LIMIT 1",
      [productId]
    );

    if (variants.length === 0) {
      return null;
    }

    const variantId = variants[0].variant_id;

    // Check if inventory exists
    const [inventory] = await db.query(
      "SELECT inventory_id FROM Inventory WHERE variant_id = ?",
      [variantId]
    );

    let newStock;
    if (inventory.length === 0) {
      // Create inventory record
      await db.query(
        "INSERT INTO Inventory (variant_id, quantity_in_stock) VALUES (?, ?)",
        [variantId, Math.max(0, quantity)]
      );
      newStock = Math.max(0, quantity);
    } else {
      // Update inventory
      await db.query(
        "UPDATE Inventory SET quantity_in_stock = quantity_in_stock + ?, last_updated = NOW() WHERE variant_id = ?",
        [quantity, variantId]
      );
      
      const [updated] = await db.query(
        "SELECT quantity_in_stock FROM Inventory WHERE variant_id = ?",
        [variantId]
      );
      newStock = updated[0]?.quantity_in_stock || 0;
    }

    return newStock;
  }

  static async getLowStock(threshold = 10) {
    const [rows] = await db.query(`
      SELECT 
        p.product_id,
        p.product_name,
        p.price,
        b.brand_name,
        COALESCE(
          (SELECT SUM(i.quantity_in_stock) 
           FROM Product_Variation pv 
           LEFT JOIN Inventory i ON pv.variant_id = i.variant_id 
           WHERE pv.product_id = p.product_id), 0
        ) as total_stock
      FROM Product p
      LEFT JOIN Brand b ON p.brand_id = b.brand_id
      WHERE p.is_active = 1
      HAVING total_stock <= ?
      ORDER BY total_stock ASC
    `, [threshold]);
    return rows;
  }

  static async getExpiring(days = 30) {
    const [rows] = await db.query(`
      SELECT 
        p.product_id,
        p.product_name,
        p.price,
        p.expiry_date,
        b.brand_name,
        DATEDIFF(p.expiry_date, CURDATE()) as days_until_expiry
      FROM Product p
      LEFT JOIN Brand b ON p.brand_id = b.brand_id
      WHERE p.is_active = 1 
        AND p.expiry_date IS NOT NULL
        AND DATEDIFF(p.expiry_date, CURDATE()) <= ?
        AND DATEDIFF(p.expiry_date, CURDATE()) >= 0
      ORDER BY days_until_expiry ASC
    `, [days]);
    return rows;
  }

  static async updatePrimaryImage(productId, imageUrl) {
    // Check if product has a primary image
    const [existing] = await db.query(
        "SELECT image_id FROM Product_Image WHERE product_id = ? AND is_primary = 1",
        [productId]
    );
    
    if (existing.length > 0) {
        // Update existing primary image
        await db.query(
            "UPDATE Product_Image SET image_url = ? WHERE product_id = ? AND is_primary = 1",
            [imageUrl, productId]
        );
    } else {
        // Insert new primary image
        await db.query(
            "INSERT INTO Product_Image (product_id, image_url, is_primary) VALUES (?, ?, ?)",
            [productId, imageUrl, 1]
        );
    }
  }
}

module.exports = ProductModel;