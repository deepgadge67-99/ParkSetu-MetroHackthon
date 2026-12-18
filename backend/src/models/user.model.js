import prisma from '../config/prisma.js';

export const SAFE_USER_SELECT = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  tokenVersion: true,
  createdAt: true,
  updatedAt: true,
};

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash: _removed, tokenVersion: _tv, ...safeUser } = user;
  return safeUser;
}

export const userModel = {
  findByEmail(email) {
    return prisma.user.findUnique({
      where: { email },
    });
  },

  findSafeById(id) {
    return prisma.user.findUnique({
      where: { id },
      select: SAFE_USER_SELECT,
    });
  },

  createUser(data) {
    return prisma.user.create({
      data,
      select: SAFE_USER_SELECT,
    });
  },

  listUsers() {
    return prisma.user.findMany({
      select: SAFE_USER_SELECT,
      orderBy: { createdAt: 'desc' },
    });
  },

  updateRole(id, role) {
    return prisma.user.update({
      where: { id },
      data: {
        role,
        tokenVersion: { increment: 1 },
      },
      select: SAFE_USER_SELECT,
    });
  },

  incrementTokenVersion(id) {
    return prisma.user.update({
      where: { id },
      data: {
        tokenVersion: { increment: 1 },
      },
      select: { id: true, tokenVersion: true },
    });
  },
};
