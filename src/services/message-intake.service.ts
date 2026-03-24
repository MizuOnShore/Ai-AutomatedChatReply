import {
  AnalyticsEventType,
  ConversationPriority,
  ConversationStatus,
  SenderType,
} from "../types/prisma.js";
import { AppError } from "../core/errors/app-error.js";
import { ConversationRepository } from "../infrastructure/repositories/conversation.repository.js";
import type { IncomingMessagePayload, ProcessingResult } from "../types/workflow.js";
import { toPrismaJson } from "../utils/prisma-json.js";
import { AnalyticsService } from "./analytics.service.js";
import { AutomationRuleEngineService } from "./automation-rule-engine.service.js";
import { BusinessContextService } from "./business-context.service.js";
import { ChannelDeliveryService } from "./channels/channel-delivery.service.js";
import { ConversationProcessingService } from "./conversation-processing.service.js";
import { SettingsService } from "./settings.service.js";

function buildDeferredCustomerReply(
  businessName: string,
  status: ConversationStatus,
): string {
  if (status === ConversationStatus.escalated) {
    return `Thanks for reaching out to ${businessName}. Your message has been routed to a support specialist, and a team member will reply shortly.`;
  }

  return `Thanks for reaching out to ${businessName}. We received your message and a team member will review it shortly.`;
}

export class MessageIntakeService {
  constructor(
    private readonly businessContextService: BusinessContextService,
    private readonly settingsService: SettingsService,
    private readonly conversationRepository: ConversationRepository,
    private readonly conversationProcessingService: ConversationProcessingService,
    private readonly automationRuleEngineService: AutomationRuleEngineService,
    private readonly analyticsService: AnalyticsService,
    private readonly channelDeliveryService: ChannelDeliveryService,
  ) {}

  async handleIncomingMessage(payload: IncomingMessagePayload): Promise<ProcessingResult> {
    const startedAt = Date.now();
    const businessId = await this.businessContextService.resolveBusinessId(payload.businessId);
    const business = await this.businessContextService.getBusinessSnapshot(businessId);
    const settings = await this.settingsService.getSettings(business);

    let conversation = await this.conversationRepository.findLatestActiveConversation(
      businessId,
      payload.source,
      payload.customerIdentifier,
    );

    if (!conversation) {
      conversation = await this.conversationRepository.createConversation({
        businessId,
        channelType: payload.source,
        customerName: payload.customerName ?? null,
        customerIdentifier: payload.customerIdentifier,
        status: ConversationStatus.open,
        lastIntent: "unknown",
        priority: ConversationPriority.medium,
      });
    }

    await this.conversationRepository.createMessage({
      conversationId: conversation.id,
      senderType: SenderType.customer,
      content: payload.message,
      rawPayloadJson: toPrismaJson({
        source: payload.source,
        ...(payload.rawPayload ?? {}),
      }),
    });

    const hydratedConversation = await this.conversationRepository.findById(conversation.id);

    if (!hydratedConversation) {
      throw new AppError(500, "CONVERSATION_RELOAD_FAILED", "Failed to reload conversation.");
    }

    const artifacts = await this.conversationProcessingService.buildReplyArtifacts(
      hydratedConversation,
      business,
      settings,
    );
    const automation = this.automationRuleEngineService.evaluate(
      artifacts.classification.intent,
      artifacts.classification.confidence,
      settings,
      artifacts.businessHours,
    );
    const processingTimeMs = Date.now() - startedAt;
    const customerFacingReply = automation.wasAutoSent
      ? artifacts.aiReply.cleanedReply
      : buildDeferredCustomerReply(business.name, automation.targetStatus);
    let deliveryResult:
      | {
          delivered: boolean;
          provider: string;
          recipientId: string;
          externalMessageId?: string;
        }
      | undefined;
    let deliveryErrorMessage: string | undefined;

    try {
      deliveryResult = await this.channelDeliveryService.deliverText(
        payload.source,
        payload.customerIdentifier,
        customerFacingReply,
      );
    } catch (error) {
      deliveryErrorMessage =
        error instanceof Error ? error.message : "Unknown outbound delivery error.";
    }

    const replySent = Boolean(deliveryResult?.delivered);
    const targetStatus =
      automation.wasAutoSent && !replySent
        ? ConversationStatus.pending_review
        : automation.targetStatus;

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

    await this.conversationRepository.createMessage({
      conversationId: conversation.id,
      senderType: SenderType.ai,
      content: artifacts.aiReply.cleanedReply,
      isDraft: !automation.wasAutoSent || !replySent,
      metadataJson: toPrismaJson({
        provider: artifacts.aiReply.provider,
        fallbackUsed: artifacts.aiReply.fallbackUsed,
        decisionType: automation.decisionType,
        businessHours: artifacts.businessHours,
        delivered: automation.wasAutoSent ? replySent : false,
        externalMessageId: automation.wasAutoSent ? deliveryResult?.externalMessageId : undefined,
        deliveryProvider: automation.wasAutoSent ? deliveryResult?.provider : undefined,
        deliveryError: automation.wasAutoSent ? deliveryErrorMessage : undefined,
      }),
    });

    if (!automation.wasAutoSent && replySent) {
      await this.conversationRepository.createMessage({
        conversationId: conversation.id,
        senderType: SenderType.ai,
        content: customerFacingReply,
        isDraft: false,
        metadataJson: toPrismaJson({
          provider: deliveryResult?.provider ?? "relaydesk",
          deliveryMode: "customer_acknowledgement",
          decisionType: automation.decisionType,
          publicFallback: true,
          delivered: true,
          externalMessageId: deliveryResult?.externalMessageId,
        }),
      });
    }

    if (deliveryErrorMessage) {
      await this.conversationRepository.createMessage({
        conversationId: conversation.id,
        senderType: SenderType.system,
        content: `Automatic outbound delivery failed for ${payload.source}.`,
        metadataJson: toPrismaJson({
          error: deliveryErrorMessage,
        }),
      });
    }

    if (targetStatus === ConversationStatus.escalated) {
      await this.conversationRepository.createMessage({
        conversationId: conversation.id,
        senderType: SenderType.system,
        content: "Conversation automatically escalated for human review.",
        metadataJson: toPrismaJson({
          intent: artifacts.classification.intent,
          reason: automation.notes,
        }),
      });
    }

    await this.conversationRepository.createAutomationDecision({
      conversationId: conversation.id,
      decisionType: automation.decisionType,
      aiConfidence: artifacts.classification.confidence,
      wasAutoSent: automation.wasAutoSent && replySent,
      ruleMatched: automation.ruleMatched,
      notes: [automation.notes, deliveryErrorMessage].filter(Boolean).join(" | ") || undefined,
      processingTimeMs,
    });

    await this.conversationRepository.updateConversation(conversation.id, {
      customerName: payload.customerName ?? conversation.customerName ?? null,
      status: targetStatus,
      lastIntent: artifacts.classification.intent,
      priority: automation.priority,
    });

    await Promise.all([
      this.analyticsService.logEvent(businessId, AnalyticsEventType.inquiry_received, {
        conversationId: conversation.id,
        eventValue: 1,
        metadataJson: { source: payload.source, customerIdentifier: payload.customerIdentifier },
      }),
      this.analyticsService.logEvent(businessId, AnalyticsEventType.intent_classified, {
        conversationId: conversation.id,
        eventValue: artifacts.classification.confidence,
        metadataJson: {
          intent: artifacts.classification.intent,
          reasoning: artifacts.classification.reasoning,
        },
      }),
      this.analyticsService.logEvent(businessId, AnalyticsEventType.kb_retrieved, {
        conversationId: conversation.id,
        eventValue: artifacts.knowledgeEntries.length,
        metadataJson: {
          entryIds: artifacts.knowledgeEntries.map((entry) => entry.id),
        },
      }),
      this.analyticsService.logEvent(businessId, AnalyticsEventType.ai_reply_generated, {
        conversationId: conversation.id,
        eventValue: 1,
        metadataJson: {
          provider: artifacts.aiReply.provider,
          fallbackUsed: artifacts.aiReply.fallbackUsed,
        },
      }),
      this.analyticsService.logEvent(businessId, AnalyticsEventType.automation_decision, {
        conversationId: conversation.id,
        eventValue: 1,
        metadataJson: {
          decisionType: automation.decisionType,
          processingTimeMs,
        },
      }),
    ]);

    return {
      conversationId: conversation.id,
      status: targetStatus,
      intent: artifacts.classification.intent,
      confidence: artifacts.classification.confidence,
      decisionType: automation.decisionType,
      reply: artifacts.aiReply.cleanedReply,
      customerFacingReply,
      replySent,
      provider: artifacts.aiReply.provider,
      fallbackUsed: artifacts.aiReply.fallbackUsed,
      kbMatches: artifacts.knowledgeEntries,
      processingTimeMs,
    };
  }
}
