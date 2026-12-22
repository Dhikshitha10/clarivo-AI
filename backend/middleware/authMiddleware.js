import Session from '../models/Session.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { hashToken } from '../utils/crypto.js';

export const SESSION_COOKIE_NAME = 'clarivo_sid';

/**
 * Protects private routes by validating the HTTP-only session cookie against MongoDB.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (!rawToken) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  const tokenHash = hashToken(rawToken);
  const session = await Session.findOne({
    tokenHash,
    expiresAt: { $gt: new Date() },
  });

  if (!session) {
    throw new ApiError(401, 'Session expired or invalid. Please log in again.');
  }

  const user = await User.findById(session.userId);
  if (!user || !user.isActive) {
    await Session.deleteOne({ _id: session._id });
    throw new ApiError(401, 'Account is inactive or unavailable.');
  }

  req.user = user;
  req.session = session;
  next();
});

/**
 * Role-based authorization middleware foundation.
 */
export const authorize = (...allowedRoles) => (req, _res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return next(
      new ApiError(403, 'You do not have permission to perform this action.')
    );
  }
  return next();
};
