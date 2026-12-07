import express from 'express';
import { register, login, getMe } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register); // POST /api/auth/register  create an account
router.post('/login', login); // POST /api/auth/login     log in
router.get('/me', protect, getMe); // GET  /api/auth/me        my profile (must be logged in)

export default router;
