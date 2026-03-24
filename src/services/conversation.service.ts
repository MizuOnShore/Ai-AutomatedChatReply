import {
  AnalyticsEventType,
  DecisionType,
  SenderType,
  type ChannelTypeValue,
  type ConversationStatusValue,
} from "../types/prisma.js";
import { notFound } from "../core/errors/app-error.js";
import { ConversationRepository } from "../infrastructure/repositories/conversation.repository.js";
import { toPrismaJson } from "../utils/prisma-json.js";
import { AnalyticsService } from "./analytics.service.js";

export class ConversationService {
  constructor(
    private readonly conversationRepository: ConversationRepository,
    private readonly analyticsService: AnalyticsService,
  ) {}

  async listConversations(
    businessId: string,
    filters: {
      status?: ConversationStatusValue;
      channelType?: ChannelTypeValue;
      take?: number;
    },
  ) {
    return this.conversationRepository.listByBusiness(businessId, filters);
  }

  async getConversationById(businessId: string, conversationId: string) {
    const conversation = await this.conversationRepository.findByIdForBusiness(businessId, conversationId);

    if (!conversation) {
      throw notFound("CONVERSATION_NOT_FOUND", "Conversation not found.");
    }

    return conversation;
  }

  async getReviewQueue(businessId: string) {
    return this.conversationRepository.listReviewQueue(businessId);
  }

  async updateStatus(
    businessId: string,
    conversationId: string,
    status: ConversationStatusValue,
    notes?: string,
  ) {
    const conversation = await this.getConversationById(businessId, conversationId);

    await this.conversationRepository.updateConversation(conversation.id, {
      status,
    });

    await this.conversationRepository.createMessage({
      conversationId: conversation.id,
      senderType: SenderType.system,
      content: `Conversation status manually updated to ${status}.`,
      metadataJson: notes ? toPrismaJson({ notes }) : undefined,
    });

    await this.conversationRepository.createAutomationDecision({
      conversationId: conversation.id,
      decisionType: DecisionType.manual_status_update,
      aiConfidence: conversation.classifications[0]?.confidence ?? 0,
      wasAutoSent: false,
      ruleMatched: "manual_status_update",
      notes,
    });

    await this.analyticsService.logEvent(businessId, AnalyticsEventType.status_updated, {
      conversationId,
      eventValue: 1,
      metadataJson: { status, notes },
    });

    return this.getConversationById(businessId, conversationId);
  }
}
