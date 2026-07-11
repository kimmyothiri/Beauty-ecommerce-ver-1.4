const db = require("../../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "beauty-secret-key-2024";

// ✅ Class နဲ့ ပြန်ရေးပါ
class CustomerAuthController {
    
    // Customer Registration
    static async register(req, res) {
        try {
            const { username, password, email, customer_name, phone_number, address } = req.body;
            
            // Check if user exists
            const [existingUser] = await db.query(
                "SELECT user_id FROM User WHERE username = ? OR email = ?",
                [username, email]
            );
            
            if (existingUser.length > 0) {
                return res.status(400).json({ message: "Username or email already exists" });
            }
            
            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);
            
            const connection = await db.getConnection();
            await connection.beginTransaction();
            
            try {
                // Get customer role
                const [role] = await connection.query(
                    "SELECT role_id FROM Role WHERE role_name = 'customer'"
                );
                const roleId = role.length > 0 ? role[0].role_id : 2;
                
                // Insert into User table
                const [userResult] = await connection.query(
                    "INSERT INTO User (username, password_hash, email, status, role_id) VALUES (?, ?, ?, ?, ?)",
                    [username, hashedPassword, email, 'active', roleId]
                );
                
                const userId = userResult.insertId;
                
                // Insert into Customer table
                const [customerResult] = await connection.query(
                    "INSERT INTO Customer (user_id, customer_name, email, phone_number, address) VALUES (?, ?, ?, ?, ?)",
                    [userId, customer_name, email, phone_number || null, address || null]
                );
                
                const customerId = customerResult.insertId;
                
                await connection.commit();
                
                // Generate token
                const token = jwt.sign(
                    { 
                        user_id: userId, 
                        username, 
                        email, 
                        customer_id: customerId,
                        role: 'customer' 
                    },
                    JWT_SECRET,
                    { expiresIn: '7d' }
                );
                
                res.status(201).json({
                    success: true,
                    token,
                    user: { 
                        user_id: userId, 
                        username, 
                        email, 
                        customer_name,
                        customer_id: customerId
                    }
                });
            } catch (error) {
                await connection.rollback();
                throw error;
            } finally {
                connection.release();
            }
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: error.message });
        }
    }

    // Customer Login
    static async login(req, res) {
        try {
            const { username, password } = req.body;
            
            const [users] = await db.query(
                `SELECT u.*, r.role_name 
                 FROM User u
                 LEFT JOIN Role r ON u.role_id = r.role_id
                 WHERE u.username = ? AND u.status = 'active'`,
                [username]
            );
            
            if (users.length === 0) {
                return res.status(401).json({ message: "Invalid credentials" });
            }
            
            const user = users[0];
            
            const isValidPassword = await bcrypt.compare(password, user.password_hash);
            
            if (!isValidPassword) {
                await db.query(
                    "UPDATE User SET failed_login_attempts = failed_login_attempts + 1 WHERE user_id = ?",
                    [user.user_id]
                );
                return res.status(401).json({ message: "Invalid credentials" });
            }
            
            await db.query(
                "UPDATE User SET failed_login_attempts = 0, last_login = NOW() WHERE user_id = ?",
                [user.user_id]
            );
            
            const [customers] = await db.query(
                "SELECT * FROM Customer WHERE user_id = ?",
                [user.user_id]
            );
            
            const token = jwt.sign(
                { 
                    user_id: user.user_id, 
                    username: user.username, 
                    email: user.email,
                    customer_id: customers[0]?.customer_id,
                    role: user.role_name || 'customer' 
                },
                JWT_SECRET,
                { expiresIn: '7d' }
            );
            
            res.json({
                success: true,
                token,
                user: {
                    user_id: user.user_id,
                    username: user.username,
                    email: user.email,
                    customer_name: customers[0]?.customer_name,
                    customer_id: customers[0]?.customer_id
                }
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: error.message });
        }
    }

    // Get Customer Profile
    static async getProfile(req, res) {
        try {
            const userId = req.user.user_id;
            
            const [users] = await db.query(
                `SELECT u.user_id, u.username, u.email, u.status, u.last_login,
                        c.customer_id, c.customer_name, c.address, c.phone_number, c.skin_type, c.allergies
                 FROM User u
                 LEFT JOIN Customer c ON u.user_id = c.user_id
                 WHERE u.user_id = ?`,
                [userId]
            );
            
            if (users.length === 0) {
                return res.status(404).json({ message: "User not found" });
            }
            
            res.json(users[0]);
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: error.message });
        }
    }

    // Update Customer Profile
    static async updateProfile(req, res) {
        try {
            const userId = req.user.user_id;
            const { customer_name, phone_number, address, skin_type, allergies } = req.body;
            
            await db.query(
                `UPDATE Customer 
                 SET customer_name = ?, phone_number = ?, address = ?, skin_type = ?, allergies = ?
                 WHERE user_id = ?`,
                [customer_name, phone_number, address, skin_type, allergies, userId]
            );
            
            res.json({ success: true, message: "Profile updated successfully" });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: error.message });
        }
    }
}

// ✅ Class တစ်ခုလုံးကို export လုပ်ပါ
module.exports = CustomerAuthController;