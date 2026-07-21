import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import mongoSanitize from "express-mongo-sanitize";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./common/config/env.js";
import { logger } from "./common/config/logger.js";
import { setupSwagger } from "./common/config/swagger.js";
import { prisma } from "./common/lib/prisma.js";
import { errorHandler } from "./common/middleware/errorHandler.js";
import { notFoundHandler } from "./common/middleware/notFound.js";
import { requestContext } from "./common/middleware/requestContext.js";
import { adminRouter, apiRouter } from "./modules/index.js";

const app = express();

const corsOrigins = env.CORS_ORIGIN.split(",")
  .map((item) => item.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: corsOrigins,
    credentials: true,
  }),
);
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  }),
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(mongoSanitize());
app.use(requestContext);
app.use(
  morgan("combined", {
    stream: {
      write: (message) => {
        logger.info("http_request", { message: message.trim() });
      },
    },
  }),
);

app.get("/health", async (_, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      status: "ok",
      timestamp: new Date().toISOString(),
      service: "music-masters-backend",
      db: "up",
    });
  } catch {
    res.status(503).json({
      status: "degraded",
      timestamp: new Date().toISOString(),
      service: "music-masters-backend",
      db: "down",
    });
  }
});

app.use("/api/v1", apiRouter);
app.use("/api", adminRouter);

if (env.API_DOCS_ENABLED) {
  setupSwagger(app);
}

app.use(notFoundHandler);
app.use(errorHandler);

export { app };
