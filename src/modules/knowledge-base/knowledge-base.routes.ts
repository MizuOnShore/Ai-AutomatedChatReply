import { Router } from "express";
import { asyncHandler } from "../../core/http/async-handler.js";
import { validateRequest } from "../../core/http/validate-request.js";
import { KnowledgeBaseController } from "./knowledge-base.controller.js";
import {
  createKnowledgeBaseBodySchema,
  knowledgeBaseListQuerySchema,
  knowledgeBaseParamsSchema,
  updateKnowledgeBaseBodySchema,
} from "./knowledge-base.schemas.js";

export function createKnowledgeBaseRoutes(knowledgeBaseController: KnowledgeBaseController) {
  const router = Router();

  router.get(
    "/kb",
    validateRequest({ query: knowledgeBaseListQuerySchema }),
    asyncHandler(knowledgeBaseController.listEntries),
  );
  router.post(
    "/kb",
    validateRequest({ body: createKnowledgeBaseBodySchema }),
    asyncHandler(knowledgeBaseController.createEntry),
  );
  router.patch(
    "/kb/:id",
    validateRequest({
      params: knowledgeBaseParamsSchema,
      body: updateKnowledgeBaseBodySchema,
    }),
    asyncHandler(knowledgeBaseController.updateEntry),
  );
  router.delete(
    "/kb/:id",
    validateRequest({ params: knowledgeBaseParamsSchema }),
    asyncHandler(knowledgeBaseController.deleteEntry),
  );

  return router;
}
