import express from 'express';
import { getDashboard } from '../controllers/dashboardController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', protect, adminOnly, getDashboard); // GET /api/dashboard  admin: numbers for the dashboard

export default router;
