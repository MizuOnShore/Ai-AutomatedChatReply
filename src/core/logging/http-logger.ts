import { randomUUID } from "node:crypto";
import { pinoHttp } from "pino-http";
import { logger } from "./logger.js";

export const httpLogger = pinoHttp({
  logger,
  genReqId: (request, response) => {
    const headerValue = request.headers["x-request-id"];
    const requestId =
      typeof headerValue === "string" && headerValue.trim().length > 0
        ? headerValue
        : randomUUID();

    response.setHeader("x-request-id", requestId);
    return requestId;
  },
  customProps: (request) => ({
    requestId: request.id,
  }),
  customLogLevel: (_request, response, error) => {
    if (error || response.statusCode >= 500) {
      return "error";
    }

    if (response.statusCode >= 400) {
      return "warn";
    }

    return "info";
  },
  customSuccessMessage: (request, response) =>
    `${request.method} ${request.url} completed with ${response.statusCode}`,
  customErrorMessage: (request, response, error) =>
    `${request.method} ${request.url} failed with ${response.statusCode}: ${error.message}`,
});
