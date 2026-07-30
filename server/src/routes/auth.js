import express from 'express';
import { body } from 'express-validator';
import {
  register,
  login,
  googleAuth,
  getProfile,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
  verify2FALogin,
} from '../controllers/authController.js';
import {
  get2FAStatus,
  setup2FA,
  verify2FA,
  disable2FA,
} from '../controllers/twoFactorController.js';
import { authenticate } from '../middleware/auth.js';
import { validate, validateRegister, validateLogin, validateForgotPassword, validateResetPassword } from '../middleware/validation.js';

const router = express.Router();

router.post('/register', validate(validateRegister), register);
router.post('/login', validate(validateLogin), login);
router.post('/google', googleAuth);
router.post('/forgot-password', validate(validateForgotPassword), forgotPassword);
router.post('/reset-password', validate(validateResetPassword), resetPassword);
router.post('/verify-email', validate([
  body('email').trim().isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('code').isLength({ min: 6, max: 6 }).isNumeric().withMessage('Verification code must be a 6-digit number'),
]), verifyEmail);
router.post('/resend-verification', validate([
  body('email').trim().isEmail().withMessage('Please enter a valid email address').normalizeEmail(),
]), resendVerification);

router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, validate([
  body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  body('theme').optional().isIn(['light', 'dark', 'system']).withMessage('Invalid theme'),
  body('notifications').optional().isBoolean().withMessage('Notifications must be a boolean'),
  body('avatar').optional().isString().withMessage('Avatar must be a string'),
]), updateProfile);
router.put('/change-password', authenticate, validate([
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
]), changePassword);

router.post('/2fa/login', validate([
  body('tempToken').notEmpty().withMessage('Temp token is required'),
  body('token').isLength({ min: 6, max: 6 }).isNumeric().withMessage('Verification code must be a 6-digit number'),
]), verify2FALogin);

router.get('/2fa/status', authenticate, get2FAStatus);
router.post('/2fa/setup', authenticate, setup2FA);
router.post('/2fa/verify', authenticate, validate([
  body('token').isLength({ min: 6, max: 6 }).isNumeric().withMessage('Verification code must be a 6-digit number'),
]), verify2FA);
router.post('/2fa/disable', authenticate, validate([
  body('token').isLength({ min: 6, max: 6 }).isNumeric().withMessage('Verification code must be a 6-digit number'),
]), disable2FA);

export default router;
