import { AnalyticsController } from "../modules/analytics/analytics.controller.js";
import { ConversationController } from "../modules/conversations/conversation.controller.js";
import { ReplyController } from "../modules/conversations/reply.controller.js";
import { HealthController } from "../modules/health/health.controller.js";
import { KnowledgeBaseController } from "../modules/knowledge-base/knowledge-base.controller.js";
import { MessageController } from "../modules/messages/message.controller.js";
import { MessengerController } from "../modules/messenger/messenger.controller.js";
import { SettingsController } from "../modules/settings/settings.controller.js";
import { AnalyticsService } from "../services/analytics.service.js";
import { AutomationRuleEngineService } from "../services/automation-rule-engine.service.js";
import { BusinessContextService } from "../services/business-context.service.js";
import { ConversationProcessingService } from "../services/conversation-processing.service.js";
import { ConversationService } from "../services/conversation.service.js";
import { HealthService } from "../services/health.service.js";
import { IntentClassifierService } from "../services/intent-classifier.service.js";
import { KnowledgeBaseService } from "../services/knowledge-base.service.js";
import { MessageIntakeService } from "../services/message-intake.service.js";
import { MessengerWebhookService } from "../services/messenger-webhook.service.js";
import { ReplyService } from "../services/reply.service.js";
import { SettingsService } from "../services/settings.service.js";
import { AnalyticsRepository } from "../infrastructure/repositories/analytics.repository.js";
import { BusinessRepository } from "../infrastructure/repositories/business.repository.js";
import { ConversationRepository } from "../infrastructure/repositories/conversation.repository.js";
import { KnowledgeBaseRepository } from "../infrastructure/repositories/knowledge-base.repository.js";
import { SettingsRepository } from "../infrastructure/repositories/settings.repository.js";
import { prisma } from "../infrastructure/database/prisma.js";
import { AIService } from "../services/ai/ai.service.js";
import { PromptBuilderService } from "../services/ai/prompt-builder.service.js";
import { ChannelDeliveryService } from "../services/channels/channel-delivery.service.js";
import { MetaMessengerService } from "../services/channels/meta-messenger.service.js";
import { MockProvider } from "../services/ai/providers/mock.provider.js";
import { OllamaProvider } from "../services/ai/providers/ollama.provider.js";

export interface AppContainer {
  businessContextService: BusinessContextService;
  healthController: HealthController;
  messageController: MessageController;
  messengerController: MessengerController;
  conversationController: ConversationController;
  replyController: ReplyController;
  knowledgeBaseController: KnowledgeBaseController;
  settingsController: SettingsController;
  analyticsController: AnalyticsController;
}

export function createContainer(): AppContainer {
  const businessRepository = new BusinessRepository(prisma);
  const settingsRepository = new SettingsRepository(prisma);
  const conversationRepository = new ConversationRepository(prisma);
  const knowledgeBaseRepository = new KnowledgeBaseRepository(prisma);
  const analyticsRepository = new AnalyticsRepository(prisma);

  const businessContextService = new BusinessContextService(businessRepository);
  const settingsService = new SettingsService(settingsRepository);
  const analyticsService = new AnalyticsService(analyticsRepository);
  const knowledgeBaseService = new KnowledgeBaseService(knowledgeBaseRepository);
  const intentClassifierService = new IntentClassifierService();
  const promptBuilderService = new PromptBuilderService();
  const ollamaProvider = new OllamaProvider();
  const mockProvider = new MockProvider();
  const metaMessengerService = new MetaMessengerService();
  const channelDeliveryService = new ChannelDeliveryService(metaMessengerService);
  const aiService = new AIService(promptBuilderService, ollamaProvider, mockProvider);
  const conversationProcessingService = new ConversationProcessingService(
    intentClassifierService,
    knowledgeBaseService,
    aiService,
  );
  const automationRuleEngineService = new AutomationRuleEngineService();
  const healthService = new HealthService(aiService, channelDeliveryService);
  const conversationService = new ConversationService(conversationRepository, analyticsService);
  const messageIntakeService = new MessageIntakeService(
    businessContextService,
    settingsService,
    conversationRepository,
    conversationProcessingService,
    automationRuleEngineService,
    analyticsService,
    channelDeliveryService,
  );
  const messengerWebhookService = new MessengerWebhookService(
    metaMessengerService,
    businessContextService,
    messageIntakeService,
  );
  const replyService = new ReplyService(
    businessContextService,
    settingsService,
    conversationRepository,
    conversationProcessingService,
    automationRuleEngineService,
    analyticsService,
    channelDeliveryService,
  );

  return {
    businessContextService,
    healthController: new HealthController(healthService),
    messageController: new MessageController(messageIntakeService),
    messengerController: new MessengerController(messengerWebhookService),
    conversationController: new ConversationController(conversationService),
    replyController: new ReplyController(replyService),
    knowledgeBaseController: new KnowledgeBaseController(knowledgeBaseService),
    settingsController: new SettingsController(businessContextService, settingsService),
    analyticsController: new AnalyticsController(analyticsService),
  };
}
