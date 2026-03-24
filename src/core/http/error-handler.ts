import type { NextFunction, Request, Response } from "express";
import { Prisma } from "../../../generated/prisma/client.js";
import { ZodError } from "zod";
import { isAppError, AppError, conflict, notFound } from "../errors/app-error.js";
import { logger } from "../logging/logger.js";
import type { ApiErrorResponse } from "../types/api.js";

function buildErrorMeta(request: Request) {
  return {
    requestId: request.id !== undefined ? String(request.id) : undefined,
    timestamp: new Date().toISOString(),
  };
}

function mapPrismaError(error: Prisma.PrismaClientKnownRequestError): AppError {
  switch (error.code) {
    case "P2002":
      return conflict("RESOURCE_CONFLICT", "A unique constraint was violated.", {
        target: error.meta?.target,
      });
    case "P2025":
      return notFound("RESOURCE_NOT_FOUND", "The requested resource was not found.");
    case "P2003":
      return new AppError(409, "RELATIONSHIP_CONFLICT", "A related resource constraint failed.", {
        field: error.meta?.field_name,
      });
    default:
      return new AppError(500, "DATABASE_ERROR", "A database error occurred.");
  }
}

export function errorHandler(
  error: unknown,
  request: Request,
  response: Response<ApiErrorResponse>,
  _next: NextFunction,
) {
  if (error instanceof ZodError) {
    return response.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed.",
        details: error.flatten(),
      },
      meta: buildErrorMeta(request),
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    error = mapPrismaError(error);
  }

  if (isAppError(error)) {
    const logMethod = error.statusCode >= 500 ? logger.error.bind(logger) : logger.warn.bind(logger);
    logMethod(
      {
        err: error,
        requestId: request.id,
        method: request.method,
        url: request.originalUrl,
        statusCode: error.statusCode,
        code: error.code,
      },
      "Request failed",
    );

    return response.status(error.statusCode).json({
      success: false,
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
      },
      meta: buildErrorMeta(request),
    });
  }

  logger.error(
    { err: error, requestId: request.id, url: request.originalUrl, method: request.method },
    "Unhandled error",
  );

  const fallbackError = new AppError(500, "INTERNAL_SERVER_ERROR", "An unexpected error occurred.");

  return response.status(fallbackError.statusCode).json({
    success: false,
    error: {
      code: fallbackError.code,
      message: fallbackError.message,
    },
    meta: buildErrorMeta(request),
  });
}
