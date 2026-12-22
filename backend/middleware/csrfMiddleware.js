import crypto from 'crypto';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

export const CSRF_COOKIE_NAME = 'clarivo_csrf';

export const getCsrfCookieOptions = () => ({
  httpOnly: false, // Readable by frontend for double-submit header
  secure: env.nodeEnv === 'production',
  sameSite: env.nodeEnv === 'production' ? 'strict' : 'lax',
  path: '/',
});

export const issueCsrfToken = (req, res) => {
  const token = crypto.randomBytes(24).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, token, getCsrfCookieOptions());
  return token;
};

/**
 * Double-submit cookie CSRF protection for state-changing requests.
 */
export const verifyCsrf = (req, _res, next) => {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return next(new ApiError(403, 'Invalid or missing CSRF token.'));
  }

  return next();
};
