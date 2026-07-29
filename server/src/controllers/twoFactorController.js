import { generateSecret, verify, generateURI } from 'otplib';
import qrcode from 'qrcode';
import User from '../models/User.js';

export const get2FAStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({ success: true, data: { enabled: user.twoFactorEnabled } });
  } catch (error) {
    next(error);
  }
};

export const setup2FA = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('+twoFactorSecret');
    if (user.twoFactorEnabled) {
      return res.status(400).json({ success: false, message: '2FA is already enabled' });
    }

    const secret = generateSecret();
    const issuer = 'ScamShield AI';
    const otpauth = generateURI({ type: 'totp', issuer, account: user.email, secret });

    user.twoFactorSecret = secret;
    await user.save();

    const qrCode = await qrcode.toDataURL(otpauth);

    res.json({
      success: true,
      data: { secret, qrCode, uri: otpauth },
    });
  } catch (error) {
    next(error);
  }
};

export const verify2FA = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ success: false, message: 'Verification code is required' });
    }

    const user = await User.findById(req.user.id).select('+twoFactorSecret');
    if (!user.twoFactorSecret) {
      return res.status(400).json({ success: false, message: '2FA has not been set up yet' });
    }
    if (user.twoFactorEnabled) {
      return res.status(400).json({ success: false, message: '2FA is already enabled' });
    }

    const isValid = verify({ token, secret: user.twoFactorSecret });
    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Invalid verification code' });
    }

    user.twoFactorEnabled = true;
    await user.save();

    res.json({ success: true, message: 'Two-factor authentication enabled successfully' });
  } catch (error) {
    next(error);
  }
};

export const disable2FA = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ success: false, message: 'Verification code is required' });
    }

    const user = await User.findById(req.user.id).select('+twoFactorSecret');
    if (!user.twoFactorEnabled || !user.twoFactorSecret) {
      return res.status(400).json({ success: false, message: '2FA is not enabled' });
    }

    const isValid = verify({ token, secret: user.twoFactorSecret });
    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Invalid verification code' });
    }

    user.twoFactorEnabled = false;
    user.twoFactorSecret = null;
    await user.save();

    res.json({ success: true, message: 'Two-factor authentication disabled' });
  } catch (error) {
    next(error);
  }
};
