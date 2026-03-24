import { Router } from "express";
import { asyncHandler } from "../../core/http/async-handler.js";
import { validateRequest } from "../../core/http/validate-request.js";
import { ConversationController } from "./conversation.controller.js";
import { ReplyController } from "./reply.controller.js";
import {
  approveReplyBodySchema,
  conversationIdParamsSchema,
  conversationListQuerySchema,
  editReplyBodySchema,
  escalateConversationBodySchema,
  generateReplyBodySchema,
  updateConversationStatusBodySchema,
} from "./conversation.schemas.js";

export function createConversationRoutes(
  conversationController: ConversationController,
  replyController: ReplyController,
) {
  const router = Router();

  router.get(
    "/conversations/review-queue",
    asyncHandler(conversationController.getReviewQueue),
  );
  router.get(
    "/conversations",
    validateRequest({ query: conversationListQuerySchema }),
    asyncHandler(conversationController.listConversations),
  );
  router.get(
    "/conversations/:id",
    validateRequest({ params: conversationIdParamsSchema }),
    asyncHandler(conversationController.getConversation),
  );
  router.patch(
    "/conversations/:id/status",
    validateRequest({
      params: conversationIdParamsSchema,
      body: updateConversationStatusBodySchema,
    }),
    asyncHandler(conversationController.updateStatus),
  );
  router.post(
    "/conversations/:id/generate-reply",
    validateRequest({
      params: conversationIdParamsSchema,
      body: generateReplyBodySchema,
    }),
    asyncHandler(replyController.generateReply),
  );
  router.post(
    "/conversations/:id/approve-reply",
    validateRequest({
      params: conversationIdParamsSchema,
      body: approveReplyBodySchema,
    }),
    asyncHandler(replyController.approveReply),
  );
  router.post(
    "/conversations/:id/edit-reply",
    validateRequest({
      params: conversationIdParamsSchema,
      body: editReplyBodySchema,
    }),
    asyncHandler(replyController.editReply),
  );
  router.post(
    "/conversations/:id/escalate",
    validateRequest({
      params: conversationIdParamsSchema,
      body: escalateConversationBodySchema,
    }),
    asyncHandler(replyController.escalateConversation),
  );

  return router;
}
