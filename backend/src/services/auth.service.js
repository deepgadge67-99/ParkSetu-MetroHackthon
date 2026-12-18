import bcrypt from 'bcryptjs';
import { ROLES } from '../constants/roles.js';
import { userModel, sanitizeUser } from '../models/user.model.js';
import ApiError from '../utils/ApiError.js';
import { signAuthToken } from '../utils/jwt.js';
import { validateLoginPayload, validateRegisterPayload } from '../utils/validators.js';

const BCRYPT_SALT_ROUNDS = 12;

export async function registerDriver(payload) {
  // Never trust a role supplied by the browser.
  if (payload && payload.role !== undefined && payload.role !== ROLES.DRIVER) {
    throw new ApiError(403, 'Public registration is restricted to Driver accounts.');
  }

  const { fullName, email, phone, password } = validateRegisterPayload(payload);

  const existing = await userModel.findByEmail(email);
  if (existing) {
    throw new ApiError(409, 'An account with this email address already exists.', {
      email: 'This email is already registered.',
    });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  // Server-enforced DRIVER role regardless of client input.
  const createdUser = await userModel.createUser({
    fullName,
    email,
    phone,
    passwordHash,
    role: ROLES.DRIVER,
  });

  const token = signAuthToken(createdUser);

  return {
    user: sanitizeUser(createdUser),
    token,
  };
}

export async function registerProvider(payload) {
  // Never trust an elevated role supplied by the browser.
  if (payload && payload.role !== undefined && payload.role !== ROLES.PARKING_PROVIDER) {
    throw new ApiError(403, 'Provider registration can only create Parking Provider accounts.');
  }

  const { fullName, email, phone, password } = validateRegisterPayload(payload);

  const existing = await userModel.findByEmail(email);
  if (existing) {
    throw new ApiError(409, 'An account with this email address already exists.', {
      email: 'This email is already registered.',
    });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  // Server-enforced PARKING_PROVIDER role.
  const createdUser = await userModel.createUser({
    fullName,
    email,
    phone,
    passwordHash,
    role: ROLES.PARKING_PROVIDER,
  });

  const token = signAuthToken(createdUser);

  return {
    user: sanitizeUser(createdUser),
    token,
  };
}

export async function loginUser(payload) {
  const { email, password } = validateLoginPayload(payload);

  const user = await userModel.findByEmail(email);
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Please contact an administrator.');
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signAuthToken(user);

  return {
    user: sanitizeUser(user),
    token,
  };
}

export async function getCurrentUser(userId) {
  const user = await userModel.findSafeById(userId);
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Authenticated user no longer exists or is inactive.');
  }
  return sanitizeUser(user);
}
