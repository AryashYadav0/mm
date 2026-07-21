import { v4 as uuidv4 } from "uuid";
import { env } from "../../../common/config/env.js";
import {
  createRefreshToken,
  createSessionAudit,
  findRefreshTokenByTokenId,
  findUserByEmail,
  findUserById,
  revokeAllUserRefreshTokens,
  revokeRefreshToken,
} from "../../../common/repositories/authRepository.js";
import { compareHash, hashValue } from "../../../common/utils/hash.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../../../common/utils/jwt.js";
import { ApiError } from "../../../common/utils/errors.js";

const durationToMs = (value) => {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const amount = Number(match[1]);
  const unit = match[2];
  if (unit === "s") return amount * 1000;
  if (unit === "m") return amount * 60 * 1000;
  if (unit === "h") return amount * 60 * 60 * 1000;
  return amount * 24 * 60 * 60 * 1000;
};

const roleCodeToFrontendRole = (roleCode) => String(roleCode).toLowerCase();

const buildTokenPayload = (user, tokenId = null) => ({
  sub: user.id,
  email: user.email,
  role: roleCodeToFrontendRole(user.role.code),
  tokenId,
});

const issueTokens = async (user) => {
  const tokenId = uuidv4();
  const accessToken = signAccessToken(buildTokenPayload(user));
  const refreshToken = signRefreshToken(buildTokenPayload(user, tokenId));
  const refreshTokenHash = await hashValue(refreshToken);
  const expiresAt = new Date(Date.now() + durationToMs(env.JWT_REFRESH_TTL || "7d"));

  await createRefreshToken({
    tokenId,
    tokenHash: refreshTokenHash,
    userId: user.id,
    expiresAt,
  });

  return { accessToken, refreshToken };
};

const login = async ({ email, password, meta }) => {
  const user = await findUserByEmail(email);
  if (!user) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const passwordMatches = await compareHash(password, user.passwordHash);
  if (!passwordMatches) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const tokens = await issueTokens(user);

  await createSessionAudit({
    userId: user.id,
    event: "LOGIN",
    ipAddress: meta?.ipAddress,
    userAgent: meta?.userAgent,
  });

  return {
    user: {
      id: user.id,
      role: roleCodeToFrontendRole(user.role.code),
      email: user.email,
      displayName: user.displayName,
      externalId: user.externalId,
      metadata: user.metadata,
    },
    ...tokens,
  };
};

const refresh = async ({ refreshToken, meta }) => {
  if (!refreshToken) {
    throw new ApiError(401, "Refresh token is required.");
  }

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, "Invalid refresh token.");
  }

  const record = await findRefreshTokenByTokenId(payload.tokenId);
  if (!record || record.revokedAt) {
    throw new ApiError(401, "Refresh token is revoked.");
  }

  if (record.expiresAt.getTime() < Date.now()) {
    throw new ApiError(401, "Refresh token expired.");
  }

  const tokenMatches = await compareHash(refreshToken, record.tokenHash);
  if (!tokenMatches) {
    throw new ApiError(401, "Refresh token mismatch.");
  }

  await revokeRefreshToken(record.id);
  const tokens = await issueTokens(record.user);

  await createSessionAudit({
    userId: record.user.id,
    event: "REFRESH",
    ipAddress: meta?.ipAddress,
    userAgent: meta?.userAgent,
  });

  return {
    user: {
      id: record.user.id,
      role: roleCodeToFrontendRole(record.user.role.code),
      email: record.user.email,
      displayName: record.user.displayName,
      externalId: record.user.externalId,
      metadata: record.user.metadata,
    },
    ...tokens,
  };
};

const logout = async ({ refreshToken, userId, meta }) => {
  if (refreshToken) {
    try {
      const payload = verifyRefreshToken(refreshToken);
      const record = await findRefreshTokenByTokenId(payload.tokenId);
      if (record && !record.revokedAt) {
        await revokeRefreshToken(record.id);
      }
    } catch {
      // Best effort revoke.
    }
  } else if (userId) {
    await revokeAllUserRefreshTokens(userId);
  }

  if (userId) {
    await createSessionAudit({
      userId,
      event: "LOGOUT",
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });
  }

  return { success: true };
};

const me = async (userId) => {
  const user = await findUserById(userId);
  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  return {
    id: user.id,
    role: roleCodeToFrontendRole(user.role.code),
    email: user.email,
    displayName: user.displayName,
    externalId: user.externalId,
    metadata: user.metadata,
  };
};

export { login, logout, me, refresh };
