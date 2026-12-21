import express from 'express';
import { createCheckout, confirmPayment } from '../controllers/paymentController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/checkout/:bookingId', protect, createCheckout); // POST /api/payments/checkout/:bookingId  open Stripe's payment page
router.post('/confirm', protect, confirmPayment); // POST /api/payments/confirm             back from Stripe: was it paid?

export default router;
