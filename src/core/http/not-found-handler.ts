import type { Request, Response } from "express";
import type { ApiErrorResponse } from "../types/api.js";

export function notFoundHandler(_request: Request, response: Response<ApiErrorResponse>) {
  return response.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: "Route not found.",
    },
    meta: {
      requestId: _request.id !== undefined ? String(_request.id) : undefined,
      timestamp: new Date().toISOString(),
    },
  });
}
