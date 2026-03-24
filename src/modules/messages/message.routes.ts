import { Router } from "express";
import { asyncHandler } from "../../core/http/async-handler.js";
import { validateRequest } from "../../core/http/validate-request.js";
import { MessageController } from "./message.controller.js";
import { incomingMessageBodySchema } from "./message.schemas.js";

export function createMessageRoutes(messageController: MessageController) {
  const router = Router();

  router.post(
    "/messages/incoming",
    validateRequest({ body: incomingMessageBodySchema }),
    asyncHandler(messageController.handleIncoming),
  );

  return router;
}
