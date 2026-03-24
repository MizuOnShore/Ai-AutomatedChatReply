import type { DatabaseClient } from "../../types/prisma.js";
import {
  AnalyticsEventType,
  ConversationStatus,
  DecisionType,
  Prisma,
  type AnalyticsEvent,
} from "../../types/prisma.js";

export interface AnalyticsEventCreateInput {
  businessId: string;
  conversationId?: string;
  eventType: typeof AnalyticsEventType[keyof typeof AnalyticsEventType];
  eventValue?: number;
  metadataJson?: Prisma.InputJsonValue;
}

export class AnalyticsRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async createEvent(data: AnalyticsEventCreateInput): Promise<AnalyticsEvent> {
    return this.prisma.analyticsEvent.create({
      data,
    });
  }

  async getSummary(businessId: string) {
    const [
      totalInquiries,
      totalConversations,
      totalDecisions,
      autoSentCount,
      escalatedCount,
      pendingReviewCount,
      averageProcessing,
    ] = await Promise.all([
      this.prisma.analyticsEvent.count({
        where: {
          businessId,
          eventType: AnalyticsEventType.inquiry_received,
        },
      }),
      this.prisma.conversation.count({
        where: { businessId },
      }),
      this.prisma.automationDecision.count({
        where: {
          conversation: { businessId },
        },
      }),
      this.prisma.automationDecision.count({
        where: {
          conversation: { businessId },
          wasAutoSent: true,
        },
      }),
      this.prisma.automationDecision.count({
        where: {
          conversation: { businessId },
          decisionType: DecisionType.escalated,
        },
      }),
      this.prisma.conversation.count({
        where: {
          businessId,
          status: ConversationStatus.pending_review,
        },
      }),
      this.prisma.automationDecision.aggregate({
        where: {
          conversation: { businessId },
          processingTimeMs: {
            not: null,
          },
        },
        _avg: {
          processingTimeMs: true,
        },
      }),
    ]);

    return {
      totalInquiries,
      totalConversations,
      autoReplyRate: totalDecisions === 0 ? 0 : autoSentCount / totalDecisions,
      escalationRate: totalDecisions === 0 ? 0 : escalatedCount / totalDecisions,
      averageProcessingTimeMs: Number(averageProcessing._avg.processingTimeMs ?? 0),
      pendingReviewCount,
    };
  }

  async getIntentBreakdown(businessId: string) {
    return this.prisma.inquiryClassification.groupBy({
      by: ["intent"],
      where: {
        conversation: { businessId },
      },
      _count: {
        intent: true,
      },
      orderBy: {
        _count: {
          intent: "desc",
        },
      },
    });
  }

  async getDecisionBreakdown(businessId: string) {
    return this.prisma.automationDecision.groupBy({
      by: ["decisionType"],
      where: {
        conversation: { businessId },
      },
      _count: {
        decisionType: true,
      },
      orderBy: {
        _count: {
          decisionType: "desc",
        },
      },
    });
  }

  async getRecentAutomationDecisions(businessId: string, since: Date) {
    return this.prisma.automationDecision.findMany({
      where: {
        conversation: { businessId },
        createdAt: {
          gte: since,
        },
      },
      select: {
        decisionType: true,
        wasAutoSent: true,
        processingTimeMs: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });
  }

  async getChannelBreakdown(businessId: string) {
    const [totals, autoReplies] = await Promise.all([
      this.prisma.conversation.groupBy({
        by: ["channelType"],
        where: { businessId },
        _count: {
          channelType: true,
        },
      }),
      this.prisma.conversation.groupBy({
        by: ["channelType"],
        where: {
          businessId,
          status: ConversationStatus.auto_replied,
        },
        _count: {
          channelType: true,
        },
      }),
    ]);

    return totals.map((row) => {
      const autoReplyRow = autoReplies.find(
        (candidate) => candidate.channelType === row.channelType,
      );

      return {
        channelType: row.channelType,
        total: row._count.channelType,
        autoReplied: autoReplyRow?._count.channelType ?? 0,
      };
    });
  }
}
