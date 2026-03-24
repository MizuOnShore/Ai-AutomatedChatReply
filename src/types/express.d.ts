import type pino from "pino";

declare global {
  namespace Express {
    interface Request {
      id?: string;
      log?: pino.Logger;
      rawBody?: string;
      context?: {
        businessId: string;
      };
      validated?: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
      };
    }
  }
}

export {};
