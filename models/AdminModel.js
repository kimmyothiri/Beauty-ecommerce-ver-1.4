const db = require('../config/db');

class AdminModel {
  static async findByEmail(email) {
    const [rows] = await db.query(
      "SELECT * FROM Admin WHERE email = ?",
      [email]
    );
    return rows[0] || null;
  }
}

module.exports = AdminModel;