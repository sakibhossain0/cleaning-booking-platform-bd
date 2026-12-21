import express from 'express';
import { getServices, getAllServices, getAddons, createService, updateService } from '../controllers/serviceController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getServices); // GET  /api/services      everyone: visible services
router.get('/addons', getAddons); // GET  /api/services/addons  everyone: extras for the booking page
router.get('/all', protect, adminOnly, getAllServices); // GET  /api/services/all  admin: hidden ones too
router.post('/', protect, adminOnly, createService); // POST /api/services      admin: add a service
router.put('/:id', protect, adminOnly, updateService); // PUT  /api/services/:id  admin: change price or picture, show or hide

export default router;
