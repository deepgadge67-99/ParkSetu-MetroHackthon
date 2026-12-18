import { env } from '../config/env.js';
import { userModel, sanitizeUser } from '../models/user.model.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyAuthToken } from '../utils/jwt.js';

function extractToken(req) {
  const cookieToken = req.cookies?.[env.authCookieName];
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  return null;
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);

  if (!token) {
    throw new ApiError(401, 'Authentication required. Please sign in.');
  }

  let decoded;
  try {
    decoded = verifyAuthToken(token);
  } catch {
    throw new ApiError(401, 'Session is invalid or has expired. Please sign in again.');
  }

  if (!decoded?.sub) {
    throw new ApiError(401, 'Invalid authentication token.');
  }

  // Always load the authoritative user record and role from PostgreSQL.
  const user = await userModel.findSafeById(decoded.sub);

  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account not found or inactive.');
  }

  if (user.tokenVersion !== decoded.tokenVersion) {
    throw new ApiError(401, 'Session has been invalidated. Please sign in again.');
  }

  req.user = sanitizeUser(user);
  next();
});
