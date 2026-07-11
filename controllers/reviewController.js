const ReviewModel = require('../models/ReviewModel');

class ReviewController {
  // Create review
  static async createReview(req, res) {
    try {
      const customerId = req.user.customer_id || req.user.userId;
      const { variant_id, rating, comment } = req.body;

      if (!variant_id || !rating) {
        return res.status(400).json({
          success: false,
          message: 'Product and rating are required'
        });
      }

      if (rating < 1 || rating > 5) {
        return res.status(400).json({
          success: false,
          message: 'Rating must be between 1 and 5'
        });
      }

      // Check if already reviewed
      const existing = await ReviewModel.findByCustomerAndVariant(customerId, variant_id);
      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'You have already reviewed this product'
        });
      }

      const reviewId = await ReviewModel.create({
        customerId,
        variantId: variant_id,
        rating,
        comment
      });

      // Update product rating
      await ReviewModel.updateProductRating(variant_id);

      res.status(201).json({
        success: true,
        message: 'Review submitted successfully!',
        review_id: reviewId
      });
    } catch (error) {
      console.error('Create review error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to submit review'
      });
    }
  }

  // Get product reviews
  static async getProductReviews(req, res) {
    try {
      const { variant_id } = req.params;
      const { limit = 10, offset = 0 } = req.query;

      const reviews = await ReviewModel.findByVariant(variant_id, limit, offset);
      const total = await ReviewModel.countByVariant(variant_id);

      res.json({
        success: true,
        reviews,
        total,
        page: Math.floor(offset / limit) + 1,
        total_pages: Math.ceil(total / limit)
      });
    } catch (error) {
      console.error('Get reviews error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch reviews'
      });
    }
  }

  // Get review summary
  static async getReviewSummary(req, res) {
    try {
      const { variant_id } = req.params;
      const summary = await ReviewModel.getSummary(variant_id);

      res.json({
        success: true,
        summary: {
          total: summary.total_reviews || 0,
          average: parseFloat(summary.average_rating || 0).toFixed(1),
          distribution: {
            5: summary.five_star || 0,
            4: summary.four_star || 0,
            3: summary.three_star || 0,
            2: summary.two_star || 0,
            1: summary.one_star || 0
          }
        }
      });
    } catch (error) {
      console.error('Get review summary error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch review summary'
      });
    }
  }

  // Get my reviews
  static async getMyReviews(req, res) {
    try {
      const customerId = req.user.customer_id || req.user.userId;
      const reviews = await ReviewModel.findByCustomer(customerId);

      res.json({
        success: true,
        reviews
      });
    } catch (error) {
      console.error('Get my reviews error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch reviews'
      });
    }
  }

  // Check if user can review
  static async checkReview(req, res) {
    try {
      const customerId = req.user.customer_id || req.user.userId;
      const { variant_id } = req.params;

      const review = await ReviewModel.findByCustomerAndVariant(customerId, variant_id);

      res.json({
        success: true,
        can_review: !review,
        already_reviewed: !!review,
        review: review || null
      });
    } catch (error) {
      console.error('Check review error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to check review status'
      });
    }
  }

  // Update review
  static async updateReview(req, res) {
    try {
      const customerId = req.user.customer_id || req.user.userId;
      const { review_id } = req.params;
      const { rating, comment } = req.body;

      const existing = await ReviewModel.verifyOwnership(review_id, customerId);
      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Review not found or does not belong to you'
        });
      }

      await ReviewModel.update(review_id, { rating, comment });
      await ReviewModel.updateProductRating(existing.variant_id);

      res.json({
        success: true,
        message: 'Review updated successfully!'
      });
    } catch (error) {
      console.error('Update review error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update review'
      });
    }
  }

  // Delete review
  static async deleteReview(req, res) {
    try {
      const customerId = req.user.customer_id || req.user.userId;
      const { review_id } = req.params;

      const existing = await ReviewModel.verifyOwnership(review_id, customerId);
      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Review not found or does not belong to you'
        });
      }

      await ReviewModel.delete(review_id);
      await ReviewModel.updateProductRating(existing.variant_id);

      res.json({
        success: true,
        message: 'Review deleted successfully!'
      });
    } catch (error) {
      console.error('Delete review error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete review'
      });
    }
  }
}

module.exports = ReviewController;