import { env } from "./core/config/env.js";
import { logger } from "./core/logging/logger.js";
import { prisma } from "./infrastructure/database/prisma.js";
import { createApp } from "./app/createApp.js";

const app = createApp();

const server = app.listen(env.app.port, () => {
  logger.info({ port: env.app.port }, "Backend server started.");
});

async function shutdown(signal: string) {
  logger.info({ signal }, "Shutting down server.");
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
