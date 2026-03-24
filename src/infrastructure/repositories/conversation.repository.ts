import type { DatabaseClient, Message } from "../../types/prisma.js";
import {
  ConversationStatus,
  Prisma,
  SenderType,
  type ChannelTypeValue,
  type ConversationPriorityValue,
  type ConversationStatusValue,
  type DecisionTypeValue,
  type InquiryIntentValue,
  type SenderTypeValue,
} from "../../types/prisma.js";

const conversationDetailsInclude = {
  messages: {
    orderBy: { createdAt: "asc" },
  },
  classifications: {
    orderBy: { createdAt: "desc" },
  },
  automationDecisions: {
    orderBy: { createdAt: "desc" },
  },
  aiGenerationLogs: {
    orderBy: { createdAt: "desc" },
  },
} satisfies Prisma.ConversationInclude;

export type ConversationDetails = Prisma.ConversationGetPayload<{
  include: typeof conversationDetailsInclude;
}>;

interface ConversationListFilters {
  status?: ConversationStatusValue;
  channelType?: ChannelTypeValue;
  take?: number;
}

export interface CreateConversationInput {
  businessId: string;
  channelType: ChannelTypeValue;
  customerName?: string | null;
  customerIdentifier: string;
  status: ConversationStatusValue;
  lastIntent: InquiryIntentValue;
  priority: ConversationPriorityValue;
}

export interface UpdateConversationInput {
  customerName?: string | null;
  status?: ConversationStatusValue;
  lastIntent?: InquiryIntentValue;
  priority?: ConversationPriorityValue;
}

export interface CreateMessageInput {
  conversationId: string;
  senderType: SenderTypeValue;
  content: string;
  isDraft?: boolean;
  rawPayloadJson?: Prisma.InputJsonValue;
  metadataJson?: Prisma.InputJsonValue;
}

export interface UpdateMessageInput {
  content?: string;
  isDraft?: boolean;
  metadataJson?: Prisma.InputJsonValue;
}

export interface CreateClassificationInput {
  conversationId: string;
  intent: InquiryIntentValue;
  confidence: number;
  reasoning: string;
}

export interface CreateAutomationDecisionInput {
  conversationId: string;
  decisionType: DecisionTypeValue;
  aiConfidence: number;
  wasAutoSent: boolean;
  ruleMatched: string;
  notes?: string;
  processingTimeMs?: number;
}

export interface CreateAiGenerationLogInput {
  conversationId: string;
  provider: string;
  model?: string;
  prompt: string;
  rawResponse?: string;
  cleanedReply?: string;
  latencyMs?: number;
  wasFallback?: boolean;
  success: boolean;
  errorMessage?: string;
}

export class ConversationRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async findById(id: string): Promise<ConversationDetails | null> {
    return this.prisma.conversation.findUnique({
      where: { id },
      include: conversationDetailsInclude,
    });
  }

  async findByIdForBusiness(
    businessId: string,
    conversationId: string,
  ): Promise<ConversationDetails | null> {
    return this.prisma.conversation.findFirst({
      where: {
        id: conversationId,
        businessId,
      },
      include: conversationDetailsInclude,
    });
  }

  async listByBusiness(
    businessId: string,
    filters: ConversationListFilters,
  ): Promise<ConversationDetails[]> {
    return this.prisma.conversation.findMany({
      where: {
        businessId,
        status: filters.status,
        channelType: filters.channelType,
      },
      include: conversationDetailsInclude,
      orderBy: { updatedAt: "desc" },
      take: filters.take ?? 25,
    });
  }

  async listReviewQueue(businessId: string): Promise<ConversationDetails[]> {
    return this.prisma.conversation.findMany({
      where: {
        businessId,
        status: {
          in: [ConversationStatus.pending_review, ConversationStatus.escalated],
        },
      },
      include: conversationDetailsInclude,
      orderBy: { updatedAt: "desc" },
    });
  }

  async findLatestActiveConversation(
    businessId: string,
    channelType: ChannelTypeValue,
    customerIdentifier: string,
  ) {
    return this.prisma.conversation.findFirst({
      where: {
        businessId,
        channelType,
        customerIdentifier,
        status: {
          not: ConversationStatus.closed,
        },
      },
      orderBy: { updatedAt: "desc" },
    });
  }

  async createConversation(data: CreateConversationInput) {
    return this.prisma.conversation.create({
      data,
    });
  }

  async updateConversation(id: string, data: UpdateConversationInput) {
    return this.prisma.conversation.update({
      where: { id },
      data,
    });
  }

  async createMessage(data: CreateMessageInput) {
    return this.prisma.message.create({
      data,
    });
  }

  async updateMessage(id: string, data: UpdateMessageInput) {
    return this.prisma.message.update({
      where: { id },
      data,
    });
  }

  async findMessageById(id: string): Promise<Message | null> {
    return this.prisma.message.findUnique({
      where: { id },
    });
  }

  async findMessageByIdForConversation(conversationId: string, messageId: string) {
    return this.prisma.message.findFirst({
      where: {
        id: messageId,
        conversationId,
      },
    });
  }

  async getLatestCustomerMessage(conversationId: string) {
    return this.prisma.message.findFirst({
      where: {
        conversationId,
        senderType: SenderType.customer,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async getLatestDraftAiMessage(conversationId: string) {
    return this.prisma.message.findFirst({
      where: {
        conversationId,
        senderType: SenderType.ai,
        isDraft: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async createClassification(data: CreateClassificationInput) {
    return this.prisma.inquiryClassification.create({
      data,
    });
  }

  async createAutomationDecision(data: CreateAutomationDecisionInput) {
    return this.prisma.automationDecision.create({
      data,
    });
  }

  async createAiGenerationLog(data: CreateAiGenerationLogInput) {
    return this.prisma.aiGenerationLog.create({
      data,
    });
  }
}
