import type { Request, Response } from "express";
import type { ApiResponseMeta, ApiSuccessResponse } from "../types/api.js";

function buildMeta(request: Request, meta?: Record<string, unknown>): ApiResponseMeta {
  return {
    requestId: request.id !== undefined ? String(request.id) : undefined,
    timestamp: new Date().toISOString(),
    ...(meta ?? {}),
  };
}

export function sendSuccess<T>(
  request: Request,
  response: Response,
  data: T,
  options?: {
    statusCode?: number;
    meta?: Record<string, unknown>;
  },
): Response<ApiSuccessResponse<T>> {
  return response.status(options?.statusCode ?? 200).json({
    success: true,
    data,
    meta: buildMeta(request, options?.meta),
  });
}
