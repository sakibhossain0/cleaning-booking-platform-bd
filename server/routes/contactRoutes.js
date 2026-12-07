import express from 'express';
import { sendMessage, getMessages, updateMessage, deleteMessage } from '../controllers/contactController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.post('/', sendMessage); // POST   /api/contact      everyone: send a message
router.get('/', protect, adminOnly, getMessages); // GET    /api/contact      admin: read the messages
router.put('/:id', protect, adminOnly, updateMessage); // PUT    /api/contact/:id  admin: change the status
router.delete('/:id', protect, adminOnly, deleteMessage); // DELETE /api/contact/:id  admin: delete a message

export default router;
