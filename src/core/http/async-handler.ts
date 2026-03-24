import type { NextFunction, Request, RequestHandler, Response } from "express";

type AsyncRequestHandler<TRequest extends Request = Request> = (
  request: TRequest,
  response: Response,
  next: NextFunction,
) => Promise<unknown>;

export function asyncHandler<TRequest extends Request = Request>(
  handler: AsyncRequestHandler<TRequest>,
): RequestHandler {
  return (request, response, next) => {
    void handler(request as TRequest, response, next).catch(next);
  };
}
