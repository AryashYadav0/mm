import { env } from "../../../common/config/env.js";
import { login, logout, me, refresh } from "../services/authService.js";
import { sendSuccess } from "../../../common/utils/http.js";

const refreshCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/api/v1/auth",
};

const clearRefreshCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/v1/auth",
};

const buildMeta = (req) => ({
  ipAddress: req.ip,
  userAgent: req.headers["user-agent"],
});

const loginController = async (req, res) => {
  const result = await login({
    email: req.validatedBody.email,
    password: req.validatedBody.password,
    meta: buildMeta(req),
  });

  res.cookie("mm_refresh_token", result.refreshToken, refreshCookieOptions);
  sendSuccess(res, result);
};

const refreshController = async (req, res) => {
  const refreshToken = req.validatedBody.refreshToken || req.cookies?.mm_refresh_token;
  const result = await refresh({
    refreshToken,
    meta: buildMeta(req),
  });

  res.cookie("mm_refresh_token", result.refreshToken, refreshCookieOptions);
  sendSuccess(res, result);
};

const logoutController = async (req, res) => {
  const refreshToken = req.validatedBody.refreshToken || req.cookies?.mm_refresh_token;
  const result = await logout({
    refreshToken,
    userId: req.user?.id,
    meta: buildMeta(req),
  });

  res.clearCookie("mm_refresh_token", clearRefreshCookieOptions);
  sendSuccess(res, result);
};

const meController = async (req, res) => {
  const result = await me(req.user.id);
  sendSuccess(res, result);
};

export { loginController, logoutController, meController, refreshController };
