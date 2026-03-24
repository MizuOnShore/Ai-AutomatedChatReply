import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny, infer as ZodInfer } from "zod";
import { badRequest } from "../errors/app-error.js";

interface RequestSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export type ValidatedRequest<
  Body = unknown,
  Query = unknown,
  Params = unknown,
> = Request & {
  context: {
    businessId: string;
  };
  validated: {
    body: Body;
    query: Query;
    params: Params;
  };
};

export type InferSchema<TSchema extends ZodTypeAny> = ZodInfer<TSchema>;

export function validateRequest(schemas: RequestSchemas) {
  return (request: Request, _response: Response, next: NextFunction) => {
    try {
      request.validated = {
        body: schemas.body ? schemas.body.parse(request.body) : undefined,
        query: schemas.query ? schemas.query.parse(request.query) : undefined,
        params: schemas.params ? schemas.params.parse(request.params) : undefined,
      };

      next();
    } catch (error) {
      next(badRequest("VALIDATION_ERROR", "Request validation failed.", error));
    }
  };
}
