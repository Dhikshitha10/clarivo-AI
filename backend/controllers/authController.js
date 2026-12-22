import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import User from '../models/User.js';
import Session from '../models/Session.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  generateSecureToken,
  hashToken,
  isValidEmail,
  validatePasswordStrength,
} from '../utils/crypto.js';
import { SESSION_COOKIE_NAME } from '../middleware/authMiddleware.js';
import { issueCsrfToken } from '../middleware/csrfMiddleware.js';
import { sendPasswordResetEmail } from '../services/emailService.js';

const BCRYPT_ROUNDS = 12;

const buildSessionCookieOptions = (rememberMe) => {
  const base = {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'strict' : 'lax',
    path: '/',
  };

  if (rememberMe) {
    base.maxAge = env.rememberMeDays * 24 * 60 * 60 * 1000;
  }

  return base;
};

const createUserSession = async ({ user, rememberMe, req, res }) => {
  const rawToken = generateSecureToken(32);
  const tokenHash = hashToken(rawToken);
  const ttlMs = rememberMe
    ? env.rememberMeDays * 24 * 60 * 60 * 1000
    : env.sessionTtlHours * 60 * 60 * 1000;

  const expiresAt = new Date(Date.now() + ttlMs);

  const session = await Session.create({
    userId: user._id,
    tokenHash,
    rememberMe: Boolean(rememberMe),
    userAgent: req.get('user-agent') || '',
    ipAddress: req.ip || '',
    expiresAt,
  });

  res.cookie(SESSION_COOKIE_NAME, rawToken, buildSessionCookieOptions(rememberMe));
  issueCsrfToken(req, res);

  return session;
};

export const getCsrfToken = (req, res) => {
  const csrfToken = issueCsrfToken(req, res);
  res.status(200).json({
    success: true,
    csrfToken,
  });
};

export const register = asyncHandler(async (req, res) => {
  const { fullName, email, password, confirmPassword, acceptTerms } = req.body;

  if (!fullName || !email || !password || !confirmPassword) {
    throw new ApiError(400, 'All required registration fields must be completed.');
  }

  if (acceptTerms !== true) {
    throw new ApiError(
      400,
      'You must accept the Terms and Conditions to create an account.'
    );
  }

  const trimmedName = String(fullName).trim();
  if (trimmedName.length < 2 || trimmedName.length > 80) {
    throw new ApiError(400, 'Full name must be between 2 and 80 characters.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!isValidEmail(normalizedEmail)) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }

  const strengthError = validatePasswordStrength(password);
  if (strengthError) {
    throw new ApiError(400, strengthError);
  }

  if (password !== confirmPassword) {
    throw new ApiError(400, 'Password and confirm password do not match.');
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const user = await User.create({
    fullName: trimmedName,
    email: normalizedEmail,
    passwordHash,
    role: 'user',
  });

  const session = await createUserSession({
    user,
    rememberMe: false,
    req,
    res,
  });

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: {
      user,
      session: {
        rememberMe: session.rememberMe,
        expiresAt: session.expiresAt,
      },
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe = false } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Email address and password are required.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!isValidEmail(normalizedEmail)) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+passwordHash'
  );

  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid email address or password.');
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid email address or password.');
  }

  const session = await createUserSession({
    user,
    rememberMe: Boolean(rememberMe),
    req,
    res,
  });

  const safeUser = user.toJSON();

  res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    data: {
      user: safeUser,
      session: {
        rememberMe: session.rememberMe,
        expiresAt: session.expiresAt,
      },
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (rawToken) {
    await Session.deleteOne({ tokenHash: hashToken(rawToken) });
  }

  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'strict' : 'lax',
    path: '/',
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
      session: {
        rememberMe: req.session.rememberMe,
        expiresAt: req.session.expiresAt,
        createdAt: req.session.createdAt,
      },
    },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email || !isValidEmail(email)) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (user && user.isActive) {
    const rawResetToken = generateSecureToken(32);
    const resetTokenHash = hashToken(rawResetToken);
    const expiresAt = new Date(
      Date.now() + env.resetTokenTtlMinutes * 60 * 1000
    );

    user.resetPasswordTokenHash = resetTokenHash;
    user.resetPasswordExpiresAt = expiresAt;
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${env.clientUrl}/reset-password?token=${rawResetToken}`;
    await sendPasswordResetEmail({
      to: user.email,
      fullName: user.fullName,
      resetUrl,
    });
  }

  res.status(200).json({
    success: true,
    message:
      'If an account with that email exists, a password reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password, confirmPassword } = req.body;

  if (!token || !password || !confirmPassword) {
    throw new ApiError(
      400,
      'Reset token, new password, and confirmation are required.'
    );
  }

  const strengthError = validatePasswordStrength(password);
  if (strengthError) {
    throw new ApiError(400, strengthError);
  }

  if (password !== confirmPassword) {
    throw new ApiError(400, 'New password and confirmation do not match.');
  }

  const tokenHash = hashToken(token);
  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user) {
    throw new ApiError(400, 'Reset token is invalid or has expired.');
  }

  user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  user.resetPasswordTokenHash = null;
  user.resetPasswordExpiresAt = null;
  await user.save();

  // Revoke all active sessions after password reset
  await Session.deleteMany({ userId: user._id });

  res.status(200).json({
    success: true,
    message: 'Password has been reset successfully. Please log in again.',
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword, confirmNewPassword } = req.body;

  if (!currentPassword || !newPassword || !confirmNewPassword) {
    throw new ApiError(400, 'All password fields are required.');
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }

  const isCurrentValid = await bcrypt.compare(
    currentPassword,
    user.passwordHash
  );
  if (!isCurrentValid) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  const strengthError = validatePasswordStrength(newPassword);
  if (strengthError) {
    throw new ApiError(400, strengthError);
  }

  if (newPassword !== confirmNewPassword) {
    throw new ApiError(400, 'New password and confirmation do not match.');
  }

  if (currentPassword === newPassword) {
    throw new ApiError(
      400,
      'New password must be different from your current password.'
    );
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();

  // Revoke all other sessions while preserving the current one
  await Session.deleteMany({
    userId: user._id,
    _id: { $ne: req.session._id },
  });

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
  });
});
