import { Router } from "express";
import { asyncHandler } from "../../core/http/async-handler.js";
import { MessengerController } from "./messenger.controller.js";

export function createMessengerRoutes(messengerController: MessengerController) {
  const router = Router();

  router.get("/webhooks/meta/messenger", asyncHandler(messengerController.verifyWebhook));
  router.post("/webhooks/meta/messenger", asyncHandler(messengerController.handleWebhook));

  return router;
}
