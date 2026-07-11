const db = require('../config/db');

class ReviewModel {
  static async create(data) {
    const { customerId, variantId, rating, comment } = data;
    const [result] = await db.query(
      `INSERT INTO review 
       (customer_id, variant_id, rating, comment, review_date) 
       VALUES (?, ?, ?, ?, NOW())`,
      [customerId, variantId, rating, comment || null]
    );
    return result.insertId;
  }

  static async findByVariant(variantId, limit = 10, offset = 0) {
    const [rows] = await db.query(
      `SELECT 
        r.*,
        c.customer_name,
        u.username
       FROM review r
       LEFT JOIN Customer c ON r.customer_id = c.customer_id
       LEFT JOIN User u ON c.user_id = u.user_id
       WHERE r.variant_id = ?
       ORDER BY r.review_date DESC
       LIMIT ? OFFSET ?`,
      [variantId, parseInt(limit), parseInt(offset)]
    );
    return rows;
  }

  static async countByVariant(variantId) {
    const [rows] = await db.query(
      'SELECT COUNT(*) as total FROM review WHERE variant_id = ?',
      [variantId]
    );
    return rows[0].total;
  }

  static async getSummary(variantId) {
    const [rows] = await db.query(
      `SELECT 
        COUNT(*) as total_reviews,
        AVG(rating) as average_rating,
        SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END) as five_star,
        SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END) as four_star,
        SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) as three_star,
        SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) as two_star,
        SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) as one_star
      FROM review 
      WHERE variant_id = ?`,
      [variantId]
    );
    return rows[0];
  }

  static async findByCustomer(customerId) {
    const [rows] = await db.query(
      `SELECT 
        r.*,
        p.product_name,
        pi.image_url
       FROM review r
       JOIN Product_Variation pv ON r.variant_id = pv.variant_id
       JOIN Product p ON pv.product_id = p.product_id
       LEFT JOIN Product_Image pi ON p.product_id = pi.product_id AND pi.is_primary = 1
       WHERE r.customer_id = ?
       ORDER BY r.review_date DESC`,
      [customerId]
    );
    return rows;
  }

  static async findByCustomerAndVariant(customerId, variantId) {
    const [rows] = await db.query(
      'SELECT * FROM review WHERE customer_id = ? AND variant_id = ?',
      [customerId, variantId]
    );
    return rows[0] || null;
  }

  static async findById(reviewId) {
    const [rows] = await db.query(
      'SELECT * FROM review WHERE review_id = ?',
      [reviewId]
    );
    return rows[0] || null;
  }

  static async update(reviewId, data) {
    const { rating, comment } = data;
    await db.query(
      'UPDATE review SET rating = ?, comment = ? WHERE review_id = ?',
      [rating, comment || null, reviewId]
    );
  }

  static async delete(reviewId) {
    await db.query('DELETE FROM review WHERE review_id = ?', [reviewId]);
  }

  static async verifyOwnership(reviewId, customerId) {
    const [rows] = await db.query(
      'SELECT * FROM review WHERE review_id = ? AND customer_id = ?',
      [reviewId, customerId]
    );
    return rows[0] || null;
  }

  static async updateProductRating(variantId) {
    const [result] = await db.query(
      `SELECT 
        AVG(rating) as avg_rating,
        COUNT(*) as total
       FROM review 
       WHERE variant_id = ?`,
      [variantId]
    );

    await db.query(
      'UPDATE Product_Variation SET average_rating = ?, total_reviews = ? WHERE variant_id = ?',
      [
        result[0].avg_rating || 0,
        result[0].total || 0,
        variantId
      ]
    );
  }
}

module.exports = ReviewModel;