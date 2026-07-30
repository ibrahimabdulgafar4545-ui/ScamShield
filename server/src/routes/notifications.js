import express from 'express';
import { body } from 'express-validator';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  clearNotifications,
  subscribeToPush,
  unsubscribeFromPush,
  sendTestPush,
} from '../controllers/notificationController.js';

const router = express.Router();

router.get('/', authenticate, validate([
  body('limit').optional().isInt({ min: 1, max: 50 }),
  body('skip').optional().isInt({ min: 0 }),
]), getNotifications);

router.patch('/read-all', authenticate, markAllAsRead);
router.delete('/', authenticate, clearNotifications);
router.patch('/:id/read', authenticate, markAsRead);

router.post('/push/subscribe', authenticate, subscribeToPush);
router.delete('/push/subscribe', authenticate, unsubscribeFromPush);
router.post('/push/test', authenticate, sendTestPush);

export default router;