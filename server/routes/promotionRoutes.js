import express from 'express';
import { getActivePromotions, getPromotions, createPromotion, updatePromotion } from '../controllers/promotionController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/active', getActivePromotions); // GET  /api/promotions/active  everyone: offers on the home page
router.get('/', protect, adminOnly, getPromotions); // GET  /api/promotions         admin: every promo code
router.post('/', protect, adminOnly, createPromotion); // POST /api/promotions         admin: add a promo code
router.put('/:id', protect, adminOnly, updatePromotion); // PUT  /api/promotions/:id     admin: switch on or off

export default router;
