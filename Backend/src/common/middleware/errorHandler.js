import { logger } from "../config/logger.js";

const errorHandler = (error, req, res, _) => {
  const isJsonParseError = error.type === "entity.parse.failed";
  const statusCode = error.statusCode || error.status || (error.name === "TokenExpiredError" ? 401 : 500);
  const message = isJsonParseError
    ? "Invalid JSON request body. Check that keys and string values use double quotes."
    : error.message || (statusCode === 401 ? "Unauthorized" : "Internal server error");
  const details = error.details || null;
  const isAuthFailure = statusCode === 401;

  if (!isAuthFailure) {
    logger.error("Unhandled error", {
      requestId: req.requestId,
      path: req.originalUrl,
      method: req.method,
      statusCode,
      message,
      details,
    });
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code: statusCode >= 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR",
      message,
      details,
      requestId: req.requestId,
    },
  });
};

export { errorHandler };
