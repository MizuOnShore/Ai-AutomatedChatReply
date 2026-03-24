export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function badRequest(code: string, message: string, details?: unknown) {
  return new AppError(400, code, message, details);
}

export function notFound(code: string, message: string, details?: unknown) {
  return new AppError(404, code, message, details);
}

export function conflict(code: string, message: string, details?: unknown) {
  return new AppError(409, code, message, details);
}
