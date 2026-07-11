// If you need to query your promotions table directly
export async function getActiveDealsFromDB(limit: number = 3) {
  // Example for MySQL with mysql2
  const mysql = require('mysql2/promise');
  
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'beauty_db',
  });

  try {
    const [rows] = await connection.execute(
      `SELECT 
        promotion_id as id,
        promo_code,
        discount_percentage,
        start_date,
        end_date,
        NULL as description
      FROM promotions 
      WHERE start_date <= NOW() 
        AND end_date >= NOW()
        AND discount_percentage > 0
      ORDER BY discount_percentage DESC
      LIMIT ?`,
      [limit]
    );

    return rows;
  } finally {
    await connection.end();
  }
}