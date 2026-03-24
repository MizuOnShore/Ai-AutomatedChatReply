import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/app-error.js";

interface BusinessContextResolver {
  resolveBusinessId(candidateId?: string): Promise<string>;
}

function getCandidateBusinessId(request: Request): string | undefined {
  const headerId = request.header("x-business-id");
  const queryId = typeof request.query.businessId === "string" ? request.query.businessId : undefined;
  const bodyId =
    request.body && typeof request.body === "object" && "businessId" in request.body
      ? String(request.body.businessId)
      : undefined;

  return headerId || queryId || bodyId;
}

export function resolveBusinessContext(resolver: BusinessContextResolver) {
  return async (request: Request, _response: Response, next: NextFunction) => {
    try {
      const businessId = await resolver.resolveBusinessId(getCandidateBusinessId(request));
      request.context = { businessId };
      next();
    } catch (error) {
      next(
        error instanceof Error
          ? error
          : new AppError(500, "BUSINESS_CONTEXT_ERROR", "Unable to resolve business context."),
      );
    }
  };
}
