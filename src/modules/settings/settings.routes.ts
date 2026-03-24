import { Router } from "express";
import { asyncHandler } from "../../core/http/async-handler.js";
import { validateRequest } from "../../core/http/validate-request.js";
import { SettingsController } from "./settings.controller.js";
import { settingsQuerySchema, updateSettingsBodySchema } from "./settings.schemas.js";

export function createSettingsRoutes(settingsController: SettingsController) {
  const router = Router();

  router.get(
    "/settings",
    validateRequest({ query: settingsQuerySchema }),
    asyncHandler(settingsController.getSettings),
  );
  router.patch(
    "/settings",
    validateRequest({ body: updateSettingsBodySchema }),
    asyncHandler(settingsController.updateSettings),
  );

  return router;
}
