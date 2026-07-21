import { app } from "./app.js";
import { env } from "./common/config/env.js";
import { logger } from "./common/config/logger.js";
import { prisma } from "./common/lib/prisma.js";

const server = app.listen(env.PORT, () => {
  console.log(`Server is running on ${env.PORT}`);
  logger.info("server_started", {
    port: env.PORT,
    nodeEnv: env.NODE_ENV,
  });
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    const message = `Port ${env.PORT} is already in use. Stop the existing backend process or set a different PORT in .env.`;
    logger.error(message, { port: env.PORT });
    console.error(message);
    process.exit(1);
  }

  logger.error("server_start_failed", {
    message: error.message,
    code: error.code,
  });
  throw error;
});

const shutdown = async (signal) => {
  logger.warn("shutdown_signal_received", { signal });
  server.close(async () => {
    await prisma.$disconnect();
    logger.info("server_stopped");
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
