import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { verify } from 'otplib';
import { generateToken, verifyToken } from '../utils/jwt.js';
import { sendVerificationEmail, sendWelcomeEmail, sendPasswordResetEmail } from '../utils/emailBrevo.js';
import { sanitizeUser, generateRandomString, generateVerificationCode } from '../utils/helpers.js';
import User from '../models/User.js';
import { JWT_SECRET } from '../config/auth.js';

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    console.log(`\n[Register] ─── Registration attempt: ${email}`);

    const existingUser = await User.findOne({ email: email.toLowerCase() });

    if (existingUser) {
      console.log(`[Register] ❌ Email already exists: ${email}`);
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const emailVerificationCode = generateVerificationCode();
    const emailVerificationCodeExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    console.log(`[Register] Generated code: ${emailVerificationCode} | Expires: ${emailVerificationCodeExpires.toISOString()}`);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      emailVerificationCode,
      emailVerificationCodeExpires,
    });

    console.log(`[Register] ✅ User created in DB. ID: ${user._id}`);
    console.log(`[Register] Sending verification email to: ${email}`);

    const emailResult = await sendVerificationEmail(email, emailVerificationCode);
    console.log(`[Register] Email send result for ${email}:`, JSON.stringify(emailResult));

    if (!emailResult.success) {
      console.warn(`[Register] ⚠️  Verification email failed but user was created. User must use Resend Code.`);
    }

    return res.status(201).json({
      success: true,
      message: 'Registration successful. Please verify your email with the code sent to your inbox.',
      data: {
        user: sanitizeUser(user),
        requiresVerification: true,
        emailSent: emailResult.success,
      },
    });
  } catch (error) {
    console.error('[Register] ❌ Unexpected error:', error.message, error.stack);
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user || !user.password) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (!user.emailVerified) {
      return res.status(403).json({
        success: false,
        message: 'Please verify your email address before logging in.',
        isEmailVerified: false,
      });
    }

    if (user.twoFactorEnabled) {
      const tempToken = generateToken({ id: user.id, email: user.email, tfa: true });
      return res.status(200).json({
        success: true,
        requiresTwoFactor: true,
        message: 'Two-factor authentication required',
        data: { tempToken },
      });
    }

    const token = generateToken({ id: user.id, email: user.email });

    user.updatedAt = new Date();
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: sanitizeUser(user),
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        user: sanitizeUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, theme, notifications, avatar } = req.body;
    const userId = req.user.id;

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (theme !== undefined) updateData.theme = theme;
    if (notifications !== undefined) updateData.notifications = notifications;
    if (avatar !== undefined) updateData.avatar = avatar;

    const user = await User.findByIdAndUpdate(userId, updateData, { new: true });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: sanitizeUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId).select('+password');

    if (!user || !user.password) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);

    if (!isCurrentPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 12);
    user.password = hashedNewPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    console.log(`\n[ForgotPassword] ─── Forgot password request: ${email}`);

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      console.log(`[ForgotPassword] ❌ No user found with email: ${email}`);
      return res.status(404).json({
        success: false,
        message: 'User not found with this email',
      });
    }

    const resetToken = generateRandomString(64);
    const resetExpires = new Date(Date.now() + 3600000);

    await User.updateOne(
      { _id: user._id },
      { $set: { passwordResetToken: resetToken, passwordResetExpires: resetExpires } }
    );
    console.log(`[ForgotPassword] Generated reset token for ${email}. Expires: ${resetExpires.toISOString()}`);
    console.log(`[ForgotPassword] Sending reset email to: ${email}`);

    const emailResult = await sendPasswordResetEmail(email, resetToken);
    console.log(`[ForgotPassword] Email send result for ${email}:`, JSON.stringify(emailResult));

    return res.status(200).json({
      success: true,
      message: 'Password reset link sent to your email',
      data: {
        emailSent: emailResult.success,
      },
    });
  } catch (error) {
    console.error('[ForgotPassword] ❌ Unexpected error:', error.message, error.stack);
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetToken +passwordResetExpires');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await User.updateOne(
      { _id: user._id },
      { $set: { password: hashedPassword, passwordResetToken: null, passwordResetExpires: null } }
    );

    return res.status(200).json({
      success: true,
      message: 'Password reset successful. Please login with your new password.',
    });
  } catch (error) {
    next(error);
  }
};

export const verifyEmail = async (req, res, next) => {
  try {
    const { email, code } = req.body;
    console.log(`\n[VerifyEmail] ─── Verify attempt: ${email} | Code: ${code}`);

    const user = await User.findOne({
      email: email.toLowerCase(),
    }).select('+emailVerificationCode +emailVerificationCodeExpires');

    if (!user) {
      console.log(`[VerifyEmail] ❌ No user found for email: ${email}`);
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code',
      });
    }

    if (!user.emailVerificationCode) {
      console.log(`[VerifyEmail] ❌ User has no pending verification code (already verified or code cleared)`);
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code',
      });
    }

    if (user.emailVerificationCodeExpires && user.emailVerificationCodeExpires < new Date()) {
      console.log(`[VerifyEmail] ❌ Code expired at: ${user.emailVerificationCodeExpires.toISOString()}`);
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired. Please request a new one.',
      });
    }

    if (user.emailVerificationCode !== code) {
      console.log(`[VerifyEmail] ❌ Code mismatch. Stored: ${user.emailVerificationCode} | Received: ${code}`);
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code',
      });
    }

    user.emailVerified = true;
    user.emailVerificationCode = null;
    user.emailVerificationCodeExpires = null;
    await user.save();
    console.log(`[VerifyEmail] ✅ Email verified for: ${email}`);

    // Send Welcome Email only AFTER successful verification
    console.log(`[VerifyEmail] Sending welcome email to: ${user.email}`);
    const welcomeResult = await sendWelcomeEmail(user.email, user.name);
    console.log(`[VerifyEmail] Welcome email result:`, JSON.stringify(welcomeResult));

    const loginToken = generateToken({ id: user.id, email: user.email });

    return res.status(200).json({
      success: true,
      message: 'Email verified successfully',
      data: {
        user: sanitizeUser(user),
        token: loginToken,
      },
    });
  } catch (error) {
    console.error('[VerifyEmail] ❌ Unexpected error:', error.message, error.stack);
    next(error);
  }
};

export const resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;
    console.log(`\n[Resend] ─── Resend request: ${email}`);

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found with this email',
      });
    }

    if (user.emailVerified) {
      return res.status(400).json({
        success: false,
        message: 'This email is already verified',
      });
    }

    const emailVerificationCode = generateVerificationCode();
    const emailVerificationCodeExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    user.emailVerificationCode = emailVerificationCode;
    user.emailVerificationCodeExpires = emailVerificationCodeExpires;
    await user.save();

    console.log(`[Resend] New code: ${emailVerificationCode} | Expires: ${emailVerificationCodeExpires.toISOString()}`);
    console.log(`[Resend] Sending verification email to: ${email}`);

    const emailResult = await sendVerificationEmail(email, emailVerificationCode);
    console.log(`[Resend] Email send result for ${email}:`, JSON.stringify(emailResult));

    return res.status(200).json({
      success: true,
      message: 'Verification code resent successfully.',
      data: {
        emailSent: emailResult.success,
      },
    });
  } catch (error) {
    console.error('[Resend] ❌ Unexpected error:', error.message, error.stack);
    next(error);
  }
};

export const verify2FALogin = async (req, res, next) => {
  try {
    const { tempToken, token } = req.body;
    if (!tempToken || !token) {
      return res.status(400).json({ success: false, message: 'Temp token and verification code are required' });
    }

    const decoded = verifyToken(tempToken);
    if (!decoded.tfa) {
      return res.status(400).json({ success: false, message: 'Invalid temp token' });
    }

    const user = await User.findById(decoded.id).select('+twoFactorSecret');
    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
      return res.status(400).json({ success: false, message: '2FA is not enabled for this account' });
    }

    const isValid = verify({ token, secret: user.twoFactorSecret });
    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Invalid verification code' });
    }

    const authToken = generateToken({ id: user.id, email: user.email });
    user.updatedAt = new Date();
    await user.save();

    res.json({
      success: true,
      message: 'Login successful',
      data: { user: sanitizeUser(user), token: authToken },
    });
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(400).json({ success: false, message: 'Invalid or expired temp token' });
    }
    next(error);
  }
};

// ─── Google OAuth ───────────────────────────────────────────────────────────
// Verifies a Google ID token (credential) returned by Google Identity Services.
// - If a user already exists with this googleId → log them in.
// - If a user exists with the same email but no googleId → link the account.
// - If no user exists → auto-create the account (emailVerified = true) and log in.
// No password is set for Google-only accounts.
export const googleAuth = async (req, res, next) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ success: false, message: 'Google credential is required.' });
    }

    // Verify the ID token with Google's tokeninfo endpoint.
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 8000);
    let googleData;
    try {
      const googleRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
        { signal: ctrl.signal }
      );
      clearTimeout(tid);
      if (!googleRes.ok) {
        return res.status(401).json({ success: false, message: 'Invalid Google token. Please try again.' });
      }
      googleData = await googleRes.json();
    } catch (e) {
      clearTimeout(tid);
      return res.status(502).json({ success: false, message: 'Unable to verify Google token. Please try again.' });
    }

    // Validate the token audience matches our configured client id (when set).
    const configuredClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    if (configuredClientId && googleData.aud !== configuredClientId) {
      return res.status(401).json({ success: false, message: 'Google token audience mismatch.' });
    }

    const googleId = googleData.sub;
    const email = (googleData.email || '').toLowerCase();
    const name = googleData.name || (email ? email.split('@')[0] : 'User');
    const emailVerified = googleData.email_verified === 'true' || googleData.email_verified === true;

    if (!googleId || !email) {
      return res.status(400).json({ success: false, message: 'Google account did not return required details.' });
    }

    // 1. Existing user linked via googleId
    let user = await User.findOne({ googleId });

    // 2. Existing user with same email — link the googleId
    if (!user) {
      user = await User.findOne({ email });
      if (user) {
        user.googleId = googleId;
        if (!user.emailVerified) user.emailVerified = emailVerified || true;
        await user.save();
      }
    }

    // 3. No user at all — auto-create
    if (!user) {
      user = await User.create({
        name,
        email,
        googleId,
        emailVerified: emailVerified || true,
        // No password — Google-only accounts can't login via password.
      });
      console.log(`[GoogleAuth] ✅ New account created for ${email}`);
    }

    if (user.isSuspended) {
      return res.status(403).json({ success: false, message: 'Account is suspended.' });
    }

    const token = generateToken({ id: user.id, email: user.email });
    user.updatedAt = new Date();
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Google authentication successful',
      data: { user: sanitizeUser(user), token },
    });
  } catch (error) {
    console.error('[GoogleAuth] ❌ Unexpected error:', error.message, error.stack);
    next(error);
  }
};



