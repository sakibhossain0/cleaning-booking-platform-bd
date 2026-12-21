import express from 'express';
import { getReviews, createReview, getAllReviews, updateReview } from '../controllers/reviewController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getReviews); // GET  /api/reviews      everyone: approved reviews
router.post('/', protect, createReview); // POST /api/reviews      customer: review a completed cleaning
router.get('/all', protect, adminOnly, getAllReviews); // GET  /api/reviews/all  admin: every review
router.put('/:id', protect, adminOnly, updateReview); // PUT  /api/reviews/:id  admin: approve or reject

export default router;
