import { prisma } from "../lib/prisma.js";

const findUserByEmail = (email) =>
  prisma.user.findUnique({
    where: { email },
    include: { role: true },
  });

const findUserById = (id) =>
  prisma.user.findUnique({
    where: { id },
    include: { role: true },
  });

const createRefreshToken = (data) => prisma.refreshToken.create({ data });

const findRefreshTokenByTokenId = (tokenId) =>
  prisma.refreshToken.findUnique({
    where: { tokenId },
    include: { user: { include: { role: true } } },
  });

const revokeRefreshToken = (id) =>
  prisma.refreshToken.update({
    where: { id },
    data: { revokedAt: new Date() },
  });

const revokeAllUserRefreshTokens = (userId) =>
  prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });

const createSessionAudit = (data) => prisma.sessionAudit.create({ data });

export {
  createRefreshToken,
  createSessionAudit,
  findRefreshTokenByTokenId,
  findUserByEmail,
  findUserById,
  revokeAllUserRefreshTokens,
  revokeRefreshToken,
};
