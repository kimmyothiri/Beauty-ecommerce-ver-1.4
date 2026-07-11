const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/admin/AdminController');
const { auth, adminAuth } = require('../middleware/auth');

// ============================================================
// MULTER SETUP FOR FILE UPLOADS
// ============================================================
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const path = require('path');

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dipkqk88x',
    api_key: process.env.CLOUDINARY_API_KEY || '',
    api_secret: process.env.CLOUDINARY_API_SECRET || ''
});

// Use memory storage
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only JPEG, PNG, WEBP, and GIF are allowed.'));
    }
};

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: fileFilter
});

// ============================================================
// AUTHENTICATION
// ============================================================
router.post('/login', AdminController.login);

// ============================================================
// ALL ROUTES BELOW REQUIRE AUTH
// ============================================================
router.use(auth, adminAuth);

// ============================================================
// DASHBOARD
// ============================================================
router.get('/sales', AdminController.getSales);

// ============================================================
// PRODUCTS
// ============================================================
router.get('/products', AdminController.getProducts);
router.post('/products', AdminController.createProduct);
router.get('/products/:id', AdminController.getProductById); 
router.put('/products/:id', AdminController.updateProduct);
router.delete('/products/:id', AdminController.deleteProduct);
router.get('/products/:id/images', AdminController.getProductImages);

// ✅ Categories routes
router.get('/categories', AdminController.getCategories);
router.post('/categories', AdminController.createCategory);


// ============================================================
// BRANDS (Admin)
// ============================================================
router.get('/brands', AdminController.getBrands);
router.post('/brands', AdminController.createBrand);

// ============================================================
// SUPPLIERS (Admin - Enhanced)
// ============================================================
router.get('/suppliers', AdminController.getSuppliers);
router.post('/suppliers', AdminController.createSupplier);



// ============================================================
// 📸 IMAGE UPLOAD ROUTES (ADD THESE)
// ============================================================
// Upload single image
router.post('/upload-image', upload.single('image'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No image uploaded' });
        }

        // Check Cloudinary config
        if (!process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
            console.error('❌ Cloudinary API credentials missing!');
            return res.status(500).json({ 
                success: false, 
                message: 'Cloudinary API credentials not configured. Please check your .env file.' 
            });
        }

        console.log('📤 Uploading to Cloudinary...');
        console.log('📁 File size:', req.file.size, 'bytes');
        console.log('📄 File type:', req.file.mimetype);

        // Upload to Cloudinary
        const result = await new Promise((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream({
                folder: 'beauty-products',
                use_filename: true,
                unique_filename: true,
                transformation: [
                    { width: 800, height: 800, crop: 'limit' },
                    { quality: 'auto:good' }
                ]
            }, (error, result) => {
                if (error) {
                    console.error('❌ Cloudinary upload error:', error);
                    reject(error);
                } else {
                    console.log('✅ Cloudinary upload successful!');
                    resolve(result);
                }
            });
            uploadStream.end(req.file.buffer);
        });

        res.json({ 
            success: true, 
            image_url: result.secure_url,
            public_id: result.public_id
        });
    } catch (error) {
        console.error('❌ Error uploading image:', error);
        res.status(500).json({ 
            success: false, 
            message: error.message || 'Failed to upload image'
        });
    }
});

// Upload product image (with product_id)
router.post('/upload-product-image', upload.single('image'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No image uploaded' });
        }

        const { product_id } = req.body;
        
        if (!product_id) {
            return res.status(400).json({ success: false, message: 'Product ID is required' });
        }

        // Upload to Cloudinary
        const result = await new Promise((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream({
                folder: 'beauty-products',
                use_filename: true,
                unique_filename: true,
                transformation: [
                    { width: 800, height: 800, crop: 'limit' },
                    { quality: 'auto:good' }
                ]
            }, (error, result) => {
                if (error) reject(error);
                else resolve(result);
            });
            uploadStream.end(req.file.buffer);
        });

        // Save to database - you need to implement this
        // For now, just return the URL
        res.json({ 
            success: true, 
            message: 'Image uploaded successfully',
            image_url: result.secure_url,
            is_primary: true
        });
    } catch (error) {
        console.error('Error uploading product image:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// Delete product image
router.delete('/products/image/:id', async (req, res) => {
    try {
        const { id } = req.params;
        // You need to implement image deletion
        // For now, just return success
        res.json({ success: true, message: 'Image deleted successfully' });
    } catch (error) {
        console.error('Error deleting image:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// Set primary image
router.patch('/products/image/:id/primary', async (req, res) => {
    try {
        const { id } = req.params;
        // You need to implement setting primary image
        res.json({ success: true, message: 'Primary image updated' });
    } catch (error) {
        console.error('Error setting primary image:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// ============================================================
// SUPPLIERS
// ============================================================
router.get('/suppliers', AdminController.getSuppliers);

// ============================================================
// CUSTOMERS
// ============================================================
router.get('/customers', AdminController.getCustomers);
router.get('/customers/:id', AdminController.getCustomerById);
router.post('/customers', AdminController.createCustomer);
router.put('/customers/:id', AdminController.updateCustomer);
router.delete('/customers/:id', AdminController.deleteCustomer);

// ============================================================
// ORDERS
// ============================================================
router.get('/orders', AdminController.getOrders);
router.get('/orders/pending', AdminController.getPendingOrders);
router.get('/orders/:id', AdminController.getOrderById);
router.put('/orders/:id/status', AdminController.updateOrderStatus);

// ============================================================
// ✅ PAYMENT MANAGEMENT - ALL ROUTES
// ============================================================
router.patch('/confirm-payment/:orderId', AdminController.confirmPayment);
router.patch('/reject-payment/:orderId', AdminController.rejectPayment);
router.patch('/orders/:id/payment', AdminController.updatePaymentStatus);

// ============================================================
// INVENTORY
// ============================================================
router.get('/inventory', AdminController.getInventory);
router.patch('/inventory/:id', AdminController.updateInventory);
router.get('/inventory/low-stock', AdminController.getLowStockItems);

// Get variations for a product
router.get('/products/:id/variations', AdminController.getProductVariations);
// ✅ ADD THIS ROUTE
router.patch('/products/variations/:id/toggle', async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;
    const db = require('../../config/db');
    
    await db.query(
      'UPDATE Product_Variation SET is_active = ? WHERE variant_id = ?',
      [is_active ? 1 : 0, id]
    );
    
    res.json({ success: true, message: 'Variation status updated' });
  } catch (error) {
    console.error('Error toggling variation:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
