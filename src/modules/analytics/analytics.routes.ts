import { Router } from "express";
import { asyncHandler } from "../../core/http/async-handler.js";
import { AnalyticsController } from "./analytics.controller.js";

export function createAnalyticsRoutes(analyticsController: AnalyticsController) {
  const router = Router();

  router.get("/analytics/summary", asyncHandler(analyticsController.getSummary));
  router.get("/analytics/intents", asyncHandler(analyticsController.getIntentBreakdown));
  router.get("/analytics/decisions", asyncHandler(analyticsController.getDecisionBreakdown));
  router.get("/analytics/timeline", asyncHandler(analyticsController.getTimeline));
  router.get("/analytics/channels", asyncHandler(analyticsController.getChannelBreakdown));

  return router;
}
