import { Router } from "express";
import type { AppContainer } from "./createContainer.js";
import { createAnalyticsRoutes } from "../modules/analytics/analytics.routes.js";
import { createConversationRoutes } from "../modules/conversations/conversation.routes.js";
import { createKnowledgeBaseRoutes } from "../modules/knowledge-base/knowledge-base.routes.js";
import { createMessageRoutes } from "../modules/messages/message.routes.js";
import { createSettingsRoutes } from "../modules/settings/settings.routes.js";

export function createApiRouter(container: AppContainer) {
  const router = Router();

  router.use(createMessageRoutes(container.messageController));
  router.use(createConversationRoutes(container.conversationController, container.replyController));
  router.use(createKnowledgeBaseRoutes(container.knowledgeBaseController));
  router.use(createSettingsRoutes(container.settingsController));
  router.use(createAnalyticsRoutes(container.analyticsController));

  return router;
}
