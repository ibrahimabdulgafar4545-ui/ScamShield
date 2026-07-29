import express from 'express';
import {
  submitContact,
  getDashboardStats,
  getMapReports,
  phoneLocationLookup,
  submitPhoneReport,
} from '../controllers/generalController.js';
import { authenticate } from '../middleware/auth.js';
import { validate, validateContact } from '../middleware/validation.js';

const router = express.Router();

router.post('/contact', validate(validateContact), submitContact);
router.get('/dashboard/stats', authenticate, getDashboardStats);
router.get('/reports/map', authenticate, getMapReports);
router.post('/reports/phone-lookup', authenticate, phoneLocationLookup);
router.post('/reports/phone', authenticate, submitPhoneReport);

export default router;
