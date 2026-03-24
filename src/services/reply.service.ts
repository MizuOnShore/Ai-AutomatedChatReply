import {
  AnalyticsEventType,
  ConversationPriority,
  ConversationStatus,
  DecisionType,
  SenderType,
  type ChannelTypeValue,
} from "../types/prisma.js";
import { AppError, notFound } from "../core/errors/app-error.js";
import { ConversationRepository } from "../infrastructure/repositories/conversation.repository.js";
import { AnalyticsService } from "./analytics.service.js";
import { AutomationRuleEngineService } from "./automation-rule-engine.service.js";
import { BusinessContextService } from "./business-context.service.js";
import { ChannelDeliveryService } from "./channels/channel-delivery.service.js";
import { ConversationProcessingService } from "./conversation-processing.service.js";
import { SettingsService } from "./settings.service.js";
import { toPrismaJson } from "../utils/prisma-json.js";

function mergeMetadata(
  current: unknown,
  next: Record<string, unknown>,
): Record<string, unknown> {
  if (!current || typeof current !== "object" || Array.isArray(current)) {
    return next;
  }

  return {
    ...(current as Record<string, unknown>),
    ...next,
  };
}

export class ReplyService {
  constructor(
    private readonly businessContextService: BusinessContextService,
    private readonly settingsService: SettingsService,
    private readonly conversationRepository: ConversationRepository,
    private readonly conversationProcessingService: ConversationProcessingService,
    private readonly automationRuleEngineService: AutomationRuleEngineService,
    private readonly analyticsService: AnalyticsService,
    private readonly channelDeliveryService: ChannelDeliveryService,
  ) {}

  async generateReply(businessId: string, conversationId: string, notes?: string) {
    const business = await this.businessContextService.getBusinessSnapshot(businessId);
    const settings = await this.settingsService.getSettings(business);
    const conversation = await this.requireConversation(businessId, conversationId);
    const artifacts = await this.conversationProcessingService.buildReplyArtifacts(
      conversation,
      business,
      settings,
    );
    const priority = this.automationRuleEngineService.getPriorityForIntent(
      artifacts.classification.intent,
    );

    await this.conversationRepository.createClassification({
      conversationId: conversation.id,
      intent: artifacts.classification.intent,
      confidence: artifacts.classification.confidence,
      reasoning: artifacts.classification.reasoning,
    });

    await this.conversationRepository.createAiGenerationLog({
      conversationId: conversation.id,
      provider: artifacts.aiReply.provider,
      model: artifacts.aiReply.model,
      prompt: artifacts.aiReply.prompt,
      rawResponse: artifacts.aiReply.rawResponse,
      cleanedReply: artifacts.aiReply.cleanedReply,
      latencyMs: artifacts.aiReply.latencyMs,
      wasFallback: artifacts.aiReply.fallbackUsed,
      success: artifacts.aiReply.success,
      errorMessage: artifacts.aiReply.errorMessage,
    });

    const draftMessage = await this.conversationRepository.createMessage({
      conversationId: conversation.id,
      senderType: SenderType.ai,
      content: artifacts.aiReply.cleanedReply,
      isDraft: true,
      metadataJson: toPrismaJson({
        provider: artifacts.aiReply.provider,
        fallbackUsed: artifacts.aiReply.fallbackUsed,
        notes,
      }),
    });

    await this.conversationRepository.updateConversation(conversation.id, {
      status:
        conversation.status === ConversationStatus.escalated
          ? ConversationStatus.escalated
          : ConversationStatus.pending_review,
      lastIntent: artifacts.classification.intent,
      priority,
    });

    await Promise.all([
      this.analyticsService.logEvent(businessId, AnalyticsEventType.intent_classified, {
        conversationId,
        eventValue: artifacts.classification.confidence,
        metadataJson: {
          intent: artifacts.classification.intent,
          reasoning: artifacts.classification.reasoning,
        },
      }),
      this.analyticsService.logEvent(businessId, AnalyticsEventType.kb_retrieved, {
        conversationId,
        eventValue: artifacts.knowledgeEntries.length,
        metadataJson: {
          entryIds: artifacts.knowledgeEntries.map((entry) => entry.id),
        },
      }),
      this.analyticsService.logEvent(businessId, AnalyticsEventType.ai_reply_generated, {
        conversationId,
        eventValue: 1,
        metadataJson: {
          provider: artifacts.aiReply.provider,
          fallbackUsed: artifacts.aiReply.fallbackUsed,
          manualGeneration: true,
        },
      }),
    ]);

    return {
      conversationId,
      draftMessageId: draftMessage.id,
      reply: artifacts.aiReply.cleanedReply,
      intent: artifacts.classification.intent,
      confidence: artifacts.classification.confidence,
      fallbackUsed: artifacts.aiReply.fallbackUsed,
    };
  }

  async approveReply(
    businessId: string,
    conversationId: string,
    input: {
      messageId?: string;
      content?: string;
      notes?: string;
    },
  ) {
    const conversation = await this.requireConversation(businessId, conversationId);
    const targetMessage = await this.resolveDraftMessage(conversationId, input.messageId);
    const latestConfidence = conversation.classifications[0]?.confidence ?? 0;
    const finalContent = input.content ?? targetMessage.content;
    const delivery = await this.deliverReply(conversation.channelType, conversation.customerIdentifier, finalContent);

    await this.conversationRepository.updateMessage(targetMessage.id, {
      content: finalContent,
      isDraft: false,
      metadataJson: toPrismaJson(
        mergeMetadata(targetMessage.metadataJson, {
          approvedAt: new Date().toISOString(),
          approvedBy: "human_reviewer",
          notes: input.notes,
          delivered: true,
          deliveryProvider: delivery.provider,
          externalMessageId: delivery.externalMessageId,
        }),
      ),
    });

    await this.conversationRepository.updateConversation(conversationId, {
      status: ConversationStatus.auto_replied,
    });

    await this.conversationRepository.createAutomationDecision({
      conversationId,
      decisionType: DecisionType.human_approved,
      aiConfidence: latestConfidence,
      wasAutoSent: false,
      ruleMatched: "human_review_approved",
      notes: input.notes,
    });

    await this.analyticsService.logEvent(businessId, AnalyticsEventType.reply_approved, {
      conversationId,
      eventValue: 1,
      metadataJson: {
        messageId: targetMessage.id,
        contentEdited: Boolean(input.content),
        notes: input.notes,
        deliveryProvider: delivery.provider,
      },
    });

    return this.requireConversation(businessId, conversationId);
  }

  async editReply(
    businessId: string,
    conversationId: string,
    input: {
      content: string;
      notes?: string;
    },
  ) {
    const conversation = await this.requireConversation(businessId, conversationId);
    const latestDraft = await this.conversationRepository.getLatestDraftAiMessage(conversationId);
    const latestConfidence = conversation.classifications[0]?.confidence ?? 0;
    const delivery = await this.deliverReply(
      conversation.channelType,
      conversation.customerIdentifier,
      input.content,
    );

    const replyMessage = await this.conversationRepository.createMessage({
      conversationId,
      senderType: SenderType.human_agent,
      content: input.content,
      isDraft: false,
      metadataJson: toPrismaJson({
        notes: input.notes,
        editedFromDraftMessageId: latestDraft?.id,
        sentBy: "human_agent",
        delivered: true,
        deliveryProvider: delivery.provider,
        externalMessageId: delivery.externalMessageId,
      }),
    });

    await this.conversationRepository.updateConversation(conversationId, {
      status: ConversationStatus.open,
    });

    await this.conversationRepository.createAutomationDecision({
      conversationId,
      decisionType: DecisionType.human_edited,
      aiConfidence: latestConfidence,
      wasAutoSent: false,
      ruleMatched: "human_review_edited",
      notes: input.notes,
    });

    await this.analyticsService.logEvent(businessId, AnalyticsEventType.reply_edited, {
      conversationId,
      eventValue: 1,
      metadataJson: {
        messageId: replyMessage.id,
        notes: input.notes,
        deliveryProvider: delivery.provider,
      },
    });

    return this.requireConversation(businessId, conversationId);
  }

  async escalateConversation(
    businessId: string,
    conversationId: string,
    input: {
      reason?: string;
    },
  ) {
    const conversation = await this.requireConversation(businessId, conversationId);
    const latestConfidence = conversation.classifications[0]?.confidence ?? 0;

    await this.conversationRepository.updateConversation(conversationId, {
      status: ConversationStatus.escalated,
      priority: ConversationPriority.urgent,
    });

    await this.conversationRepository.createMessage({
      conversationId,
      senderType: SenderType.system,
      content: "Conversation manually escalated to a human agent.",
      metadataJson: toPrismaJson({
        reason: input.reason,
      }),
    });

    await this.conversationRepository.createAutomationDecision({
      conversationId,
      decisionType: DecisionType.escalated,
      aiConfidence: latestConfidence,
      wasAutoSent: false,
      ruleMatched: "manual_escalation",
      notes: input.reason,
    });

    await this.analyticsService.logEvent(businessId, AnalyticsEventType.conversation_escalated, {
      conversationId,
      eventValue: 1,
      metadataJson: {
        reason: input.reason,
      },
    });

    return this.requireConversation(businessId, conversationId);
  }

  private async requireConversation(businessId: string, conversationId: string) {
    const conversation = await this.conversationRepository.findByIdForBusiness(
      businessId,
      conversationId,
    );

    if (!conversation) {
      throw notFound("CONVERSATION_NOT_FOUND", "Conversation not found.");
    }

    return conversation;
  }

  private async resolveDraftMessage(conversationId: string, messageId?: string) {
    if (messageId) {
      const message = await this.conversationRepository.findMessageByIdForConversation(
        conversationId,
        messageId,
      );

      if (!message || !message.isDraft) {
        throw notFound("DRAFT_REPLY_NOT_FOUND", "Draft reply not found.");
      }

      return message;
    }

    const latestDraft = await this.conversationRepository.getLatestDraftAiMessage(conversationId);

    if (!latestDraft) {
      throw notFound("DRAFT_REPLY_NOT_FOUND", "Draft reply not found.");
    }

    return latestDraft;
  }

  private async deliverReply(
    channelType: ChannelTypeValue,
    customerIdentifier: string,
    content: string,
  ) {
    const delivery = await this.channelDeliveryService.deliverText(
      channelType,
      customerIdentifier,
      content,
    );

    if (!delivery.delivered) {
      throw new AppError(
        501,
        "CHANNEL_DELIVERY_NOT_IMPLEMENTED",
        `Outbound delivery is not implemented for ${channelType}.`,
      );
    }

    return delivery;
  }
}
