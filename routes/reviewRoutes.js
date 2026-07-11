const express = require('express');
const router = express.Router();
const ReviewController = require('../controllers/ReviewController');
const { authenticateCustomer } = require('../middleware/auth');

// ===== PUBLIC ROUTES =====
router.get('/product/:variant_id', ReviewController.getProductReviews);
router.get('/product/:variant_id/summary', ReviewController.getReviewSummary);

// ===== PROTECTED ROUTES =====
router.use(authenticateCustomer);

router.post('/', ReviewController.createReview);
router.get('/my-reviews', ReviewController.getMyReviews);
router.get('/check/:variant_id', ReviewController.checkReview);
router.put('/:review_id', ReviewController.updateReview);
router.delete('/:review_id', ReviewController.deleteReview);

module.exports = router;