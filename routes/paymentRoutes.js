const express = require('express');
const router = express.Router();
const PaymentController = require('../controllers/PaymentController');
const { auth, adminAuth } = require('../middleware/auth');

// ===== PUBLIC ROUTES =====
router.get('/methods', PaymentController.getPaymentMethods);

// ===== ADMIN ROUTES =====
router.get('/admin/methods', auth, adminAuth, PaymentController.getAllPaymentMethods);
router.post('/admin/methods', auth, adminAuth, PaymentController.createPaymentMethod);
router.put('/admin/methods/:id', auth, adminAuth, PaymentController.updatePaymentMethod);
router.patch('/admin/methods/:id/toggle', auth, adminAuth, PaymentController.togglePaymentMethod);
router.delete('/admin/methods/:id', auth, adminAuth, PaymentController.deletePaymentMethod);
router.patch('/admin/confirm-payment/:orderId', auth, adminAuth, PaymentController.confirmPayment);
router.get('/admin/stats', auth, adminAuth, PaymentController.getPaymentStats);

module.exports = router;