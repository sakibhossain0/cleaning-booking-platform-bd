import express from 'express';
import { getCustomers, updateCustomer } from '../controllers/userController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', protect, adminOnly, getCustomers); // GET /api/users      admin: customers
router.put('/:id', protect, adminOnly, updateCustomer); // PUT /api/users/:id  admin: block or unblock

export default router;
