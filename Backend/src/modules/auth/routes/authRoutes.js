import { Router } from "express";
import {
  loginController,
  logoutController,
  meController,
  refreshController,
} from "../controllers/authController.js";
import { authMiddleware } from "../../../common/middleware/auth.js";
import { validateBody } from "../../../common/middleware/validate.js";
import { asyncHandler } from "../../../common/utils/asyncHandler.js";
import { loginSchema, logoutSchema, refreshSchema } from "../validators/authSchemas.js";

const authRouter = Router();

/**
 * @openapi
 * /api/v1/auth/login:
 *   post:
 *     summary: Login
 *     tags: [Auth]
 */
authRouter.post(
  "/login",
  validateBody(loginSchema),
  asyncHandler(loginController),
);

/**
 * @openapi
 * /api/v1/auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     tags: [Auth]
 */
authRouter.post(
  "/refresh",
  validateBody(refreshSchema),
  asyncHandler(refreshController),
);

/**
 * @openapi
 * /api/v1/auth/logout:
 *   post:
 *     summary: Logout
 *     tags: [Auth]
 */
authRouter.post(
  "/logout",
  validateBody(logoutSchema),
  asyncHandler(logoutController),
);

/**
 * @openapi
 * /api/v1/auth/me:
 *   get:
 *     summary: Get current user
 *     tags: [Auth]
 */
authRouter.get("/me", authMiddleware, asyncHandler(meController));

export { authRouter };
