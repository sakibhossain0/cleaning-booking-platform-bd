import express from 'express';
import { getSettings, updateSettings } from '../controllers/settingController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getSettings); // GET /api/settings  everyone: hotline, WhatsApp, address
router.put('/', protect, adminOnly, updateSettings); // PUT /api/settings  admin: change them

export default router;
