import express from 'express';
import { getCleaners, createCleaner, updateCleaner } from '../controllers/cleanerController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', protect, adminOnly, getCleaners); // GET  /api/cleaners      admin: the team
router.post('/', protect, adminOnly, createCleaner); // POST /api/cleaners      admin: add a cleaner
router.put('/:id', protect, adminOnly, updateCleaner); // PUT  /api/cleaners/:id  admin: active, on leave or inactive

export default router;
