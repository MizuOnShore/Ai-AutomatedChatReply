import { Router } from "express";
import { asyncHandler } from "../../core/http/async-handler.js";
import { HealthController } from "./health.controller.js";

export function createHealthRoutes(healthController: HealthController) {
  const router = Router();

  router.get("/health", asyncHandler(healthController.getApiHealth));
  router.get("/health/db", asyncHandler(healthController.getDatabaseHealth));
  router.get("/health/ollama", asyncHandler(healthController.getOllamaHealth));
  router.get("/health/messenger", asyncHandler(healthController.getMessengerHealth));

  return router;
}
