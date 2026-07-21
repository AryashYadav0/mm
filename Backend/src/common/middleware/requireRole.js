import { ApiError } from "../utils/errors.js";

const requireRole = (...allowedRoles) => (req, _, next) => {
  if (!req.user) {
    return next(new ApiError(401, "Authentication required."));
  }

  const rawRole = req.user.role?.code || req.user.role || "";
  const normalizedRole = String(rawRole).toLowerCase();

  if (!allowedRoles.includes(normalizedRole)) {
    return next(new ApiError(403, "Insufficient permission for this resource."));
  }

  return next();
};

export { requireRole };
