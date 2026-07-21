import { verifyAccessToken } from "../utils/jwt.js";
import { ApiError } from "../utils/errors.js";
import { prisma } from "../lib/prisma.js";

const authMiddleware = async (req, _, next) => {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      throw new ApiError(401, "Missing or invalid authorization token.");
    }

    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        role: true,
        displayName: true,
        externalId: true,
        metadata: true,
      },
    });

    if (!user) {
      throw new ApiError(401, "User session is no longer valid.");
    }

    req.user = user;
    next();
  } catch (error) {
    if (error?.name === "TokenExpiredError") {
      next(new ApiError(401, "Session expired."));
      return;
    }

    if (error?.name === "JsonWebTokenError") {
      next(new ApiError(401, "Invalid session token."));
      return;
    }

    next(error);
  }
};

export { authMiddleware };
