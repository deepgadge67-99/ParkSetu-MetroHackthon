import { env } from '../config/env.js';
import {
  getCurrentUser,
  loginUser,
  registerDriver,
  registerProvider,
} from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getAuthCookieOptions, getClearCookieOptions } from '../utils/jwt.js';

export const register = asyncHandler(async (req, res) => {
  const { user, token } = await registerDriver(req.body);

  res.cookie(env.authCookieName, token, getAuthCookieOptions());

  res.status(201).json({
    success: true,
    message: 'Driver account registered successfully.',
    data: { user },
  });
});

export const registerProviderAccount = asyncHandler(async (req, res) => {
  const { user, token } = await registerProvider(req.body);

  res.cookie(env.authCookieName, token, getAuthCookieOptions());

  res.status(201).json({
    success: true,
    message: 'Parking Provider account registered successfully.',
    data: { user },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { user, token } = await loginUser(req.body);

  res.cookie(env.authCookieName, token, getAuthCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    data: { user },
  });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(env.authCookieName, getClearCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
});

export const me = asyncHandler(async (req, res) => {
  const user = await getCurrentUser(req.user.id);

  res.status(200).json({
    success: true,
    data: { user },
  });
});
