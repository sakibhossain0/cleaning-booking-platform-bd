import express from 'express';
import {
  getQuote,
  createBooking,
  getMyBookings,
  cancelBooking,
  getAllBookings,
  updateBooking,
} from '../controllers/bookingController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.post('/quote', getQuote); // POST /api/bookings/quote       everyone: live price on the booking page
router.post('/', protect, createBooking); // POST /api/bookings             customer: book a cleaning
router.get('/my', protect, getMyBookings); // GET  /api/bookings/my          customer: my bookings
router.put('/:id/cancel', protect, cancelBooking); // PUT  /api/bookings/:id/cancel  customer: cancel
router.get('/', protect, adminOnly, getAllBookings); // GET  /api/bookings             admin: all bookings
router.put('/:id', protect, adminOnly, updateBooking); // PUT  /api/bookings/:id         admin: status, cleaners, payment

export default router;
