import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "../core/config/env.js";
import { errorHandler } from "../core/http/error-handler.js";
import { notFoundHandler } from "../core/http/not-found-handler.js";
import { resolveBusinessContext } from "../core/http/resolve-business-context.js";
import { httpLogger } from "../core/logging/http-logger.js";
import { createHealthRoutes } from "../modules/health/health.routes.js";
import { createMessengerRoutes } from "../modules/messenger/messenger.routes.js";
import { createApiRouter } from "./createApiRouter.js";
import { createContainer } from "./createContainer.js";

export function createApp() {
  const app = express();
  const container = createContainer();
  const apiHealthRoutes = createHealthRoutes(container.healthController);
  const apiMessengerRoutes = createMessengerRoutes(container.messengerController);

  app.use(helmet());
  app.use(cors());
  app.use(
    express.json({
      limit: env.app.jsonBodyLimit,
      verify: (request, _response, buffer) => {
        (request as express.Request).rawBody = buffer.toString("utf8");
      },
    }),
  );
  app.use(httpLogger);

  app.use(createHealthRoutes(container.healthController));
  app.use(createMessengerRoutes(container.messengerController));
  app.use(env.app.apiPrefix, apiHealthRoutes);
  app.use(env.app.apiPrefix, apiMessengerRoutes);
  app.use(
    env.app.apiPrefix,
    resolveBusinessContext(container.businessContextService),
    createApiRouter(container),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
