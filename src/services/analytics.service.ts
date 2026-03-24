import type { Prisma } from "../types/prisma.js";
import { AnalyticsEventType } from "../types/prisma.js";
import { AnalyticsRepository } from "../infrastructure/repositories/analytics.repository.js";
import type { AnalyticsSummary } from "../types/workflow.js";

export class AnalyticsService {
  constructor(private readonly analyticsRepository: AnalyticsRepository) {}

  async logEvent(
    businessId: string,
    eventType: AnalyticsEventType,
    options?: {
      conversationId?: string;
      eventValue?: number;
      metadataJson?: Record<string, unknown>;
    },
  ) {
    return this.analyticsRepository.createEvent({
      businessId,
      conversationId: options?.conversationId,
      eventType,
      eventValue: options?.eventValue,
      metadataJson: options?.metadataJson as Prisma.InputJsonValue | undefined,
    });
  }

  async getSummary(businessId: string): Promise<AnalyticsSummary> {
    const summary = await this.analyticsRepository.getSummary(businessId);

    return {
      ...summary,
      autoReplyRate: Number((summary.autoReplyRate * 100).toFixed(2)),
      escalationRate: Number((summary.escalationRate * 100).toFixed(2)),
      averageProcessingTimeMs: Number(summary.averageProcessingTimeMs.toFixed(0)),
    };
  }

  async getIntentBreakdown(businessId: string) {
    const rows = await this.analyticsRepository.getIntentBreakdown(businessId);

    return rows.map((row) => ({
      intent: row.intent,
      count: row._count.intent,
    }));
  }

  async getDecisionBreakdown(businessId: string) {
    const rows = await this.analyticsRepository.getDecisionBreakdown(businessId);

    return rows.map((row) => ({
      decisionType: row.decisionType,
      count: row._count.decisionType,
    }));
  }

  async getTimeline(businessId: string) {
    const today = new Date();
    const start = new Date(today);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 6);

    const rows = await this.analyticsRepository.getRecentAutomationDecisions(businessId, start);
    const buckets = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);

      return {
        key: date.toISOString().slice(0, 10),
        label: new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date),
        date: date.toISOString().slice(0, 10),
        processingTimes: [] as number[],
        decisionCount: 0,
        autoReplies: 0,
        escalations: 0,
      };
    });

    for (const row of rows) {
      const key = row.createdAt.toISOString().slice(0, 10);
      const bucket = buckets.find((candidate) => candidate.key === key);

      if (!bucket) {
        continue;
      }

      bucket.decisionCount += 1;

      if (typeof row.processingTimeMs === "number") {
        bucket.processingTimes.push(row.processingTimeMs);
      }

      if (row.wasAutoSent) {
        bucket.autoReplies += 1;
      }

      if (row.decisionType === "escalated") {
        bucket.escalations += 1;
      }
    }

    return buckets.map((bucket) => ({
      label: bucket.label,
      date: bucket.date,
      avgProcessingTimeMs:
        bucket.processingTimes.length === 0
          ? 0
          : Math.round(
              bucket.processingTimes.reduce((total, value) => total + value, 0) /
                bucket.processingTimes.length,
            ),
      decisionCount: bucket.decisionCount,
      autoReplies: bucket.autoReplies,
      escalations: bucket.escalations,
    }));
  }

  async getChannelBreakdown(businessId: string) {
    const rows = await this.analyticsRepository.getChannelBreakdown(businessId);

    return rows.map((row) => ({
      channelType: row.channelType,
      total: row.total,
      autoReplied: row.autoReplied,
      successRate: row.total === 0 ? 0 : Number(((row.autoReplied / row.total) * 100).toFixed(2)),
    }));
  }
}
