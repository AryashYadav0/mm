const validateBody = (schema) => (req, _, next) => {
  const result = schema.safeParse(req.body ?? {});

  if (!result.success) {
    return next({
      statusCode: 400,
      message: "Validation failed",
      details: result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  req.validatedBody = result.data;
  return next();
};

const validateParams = (schema) => (req, _, next) => {
  const result = schema.safeParse(req.params);

  if (!result.success) {
    return next({
      statusCode: 400,
      message: "Validation failed",
      details: result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  req.validatedParams = result.data;
  return next();
};

const validateQuery = (schema) => (req, _, next) => {
  const result = schema.safeParse(req.query);

  if (!result.success) {
    return next({
      statusCode: 400,
      message: "Validation failed",
      details: result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  req.validatedQuery = result.data;
  return next();
};

export { validateBody, validateParams, validateQuery };
