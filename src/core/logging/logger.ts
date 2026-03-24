import pino from "pino";
import { env } from "../config/env.js";

export const logger = pino({
  name: env.app.name,
  level: env.logging.level,
  base: {
    service: env.app.name,
    environment: env.app.nodeEnv,
  },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers['set-cookie']",
      "request.headers.authorization",
      "request.headers.cookie",
    ],
    censor: "[REDACTED]",
  },
  formatters: {
    level: (label) => ({ level: label }),
  },
  transport:
    env.logging.pretty
      ? {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
            singleLine: true,
          },
        }
      : undefined,
});

export function createModuleLogger(moduleName: string) {
  return logger.child({ module: moduleName });
}
