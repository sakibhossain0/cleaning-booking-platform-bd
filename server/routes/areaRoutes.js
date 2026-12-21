import express from 'express';
import { getAreas, getAllAreas, createArea, updateArea } from '../controllers/areaController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getAreas); // GET  /api/areas      everyone: areas we serve
router.get('/all', protect, adminOnly, getAllAreas); // GET  /api/areas/all  admin: hidden ones too
router.post('/', protect, adminOnly, createArea); // POST /api/areas      admin: add an area
router.put('/:id', protect, adminOnly, updateArea); // PUT  /api/areas/:id  admin: travel fee, show or hide

export default router;
