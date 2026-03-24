import type { BusinessSnapshot } from "../infrastructure/repositories/business.repository.js";
import type { ConversationDetails } from "../infrastructure/repositories/conversation.repository.js";
import type { SystemSetting } from "../types/prisma.js";
import { AppError } from "../core/errors/app-error.js";
import { getBusinessHoursState } from "../utils/business-hours.js";
import { AIService } from "./ai/ai.service.js";
import { IntentClassifierService } from "./intent-classifier.service.js";
import { KnowledgeBaseService } from "./knowledge-base.service.js";

export class ConversationProcessingService {
  constructor(
    private readonly intentClassifierService: IntentClassifierService,
    private readonly knowledgeBaseService: KnowledgeBaseService,
    private readonly aiService: AIService,
  ) {}

  async buildReplyArtifacts(
    conversation: ConversationDetails,
    business: BusinessSnapshot,
    settings: SystemSetting,
  ) {
    const latestCustomerMessage = conversation.messages
      .filter((message) => message.senderType === "customer")
      .slice(-1)[0];

    if (!latestCustomerMessage) {
      throw new AppError(
        400,
        "NO_CUSTOMER_MESSAGE",
        "Conversation does not contain a customer message to process.",
      );
    }

    const classification = this.intentClassifierService.classify(latestCustomerMessage.content);
    const knowledgeEntries = await this.knowledgeBaseService.findRelevantEntries(
      business.id,
      classification.intent,
      latestCustomerMessage.content,
    );
    const businessHours = getBusinessHoursState(
      settings.timezone,
      settings.businessHoursStart,
      settings.businessHoursEnd,
    );
    const aiReply = await this.aiService.generateReply(
      {
        conversationId: conversation.id,
        businessName: business.name,
        businessTimezone: settings.timezone,
        customerName: conversation.customerName,
        intent: classification.intent,
        customerMessage: latestCustomerMessage.content,
        conversationHistory: conversation.messages.map((message) => ({
          senderType: message.senderType,
          content: message.content,
          createdAt: message.createdAt,
        })),
        knowledgeEntries,
        outsideBusinessHours: !businessHours.inBusinessHours,
        businessHoursLabel: businessHours.window,
      },
      settings.aiProvider,
    );

    return {
      latestCustomerMessage,
      classification,
      knowledgeEntries,
      businessHours,
      aiReply,
    };
  }
}
