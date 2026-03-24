import { ConversationPriority, ConversationStatus, DecisionType, InquiryIntent } from "../types/prisma.js";
import type { SystemSetting, InquiryIntentValue } from "../types/prisma.js";
import type { AutomationEvaluation, BusinessHoursState } from "../types/workflow.js";

function readIntentList(
  rules: unknown,
  key: string,
  fallback: InquiryIntentValue[],
): InquiryIntentValue[] {
  if (!rules || typeof rules !== "object") {
    return fallback;
  }

  const value = (rules as Record<string, unknown>)[key];

  if (!Array.isArray(value)) {
    return fallback;
  }

  return value.filter((item): item is InquiryIntentValue => typeof item === "string");
}

export class AutomationRuleEngineService {
  private readonly safeIntents = new Set<InquiryIntentValue>([
    InquiryIntent.product_availability,
    InquiryIntent.pricing,
    InquiryIntent.store_location,
    InquiryIntent.greeting,
  ]);

  evaluate(
    intent: InquiryIntentValue,
    confidence: number,
    settings: SystemSetting,
    businessHours: BusinessHoursState,
  ): AutomationEvaluation {
    const escalateIntents = readIntentList(settings.escalationRules, "escalateIntents", [
      InquiryIntent.complaint,
      InquiryIntent.refund_request,
    ]);
    const reviewIntents = readIntentList(settings.escalationRules, "reviewIntents", [
      InquiryIntent.order_issue,
      InquiryIntent.unknown,
    ]);
    const priority = this.getPriorityForIntent(intent);

    if (!settings.autoReplyEnabled) {
      return {
        decisionType: DecisionType.pending_review,
        targetStatus: ConversationStatus.pending_review,
        wasAutoSent: false,
        ruleMatched: "auto_reply_disabled",
        notes: "Auto reply is disabled in system settings.",
        priority,
        requiresReview: true,
      };
    }

    if (escalateIntents.includes(intent)) {
      return {
        decisionType: DecisionType.escalated,
        targetStatus: ConversationStatus.escalated,
        wasAutoSent: false,
        ruleMatched: "high_risk_intent_escalation",
        notes: "Intent is configured for escalation.",
        priority,
        requiresReview: true,
      };
    }

    if (reviewIntents.includes(intent) || !this.safeIntents.has(intent)) {
      return {
        decisionType: DecisionType.pending_review,
        targetStatus: ConversationStatus.pending_review,
        wasAutoSent: false,
        ruleMatched: "review_required_intent",
        notes: "Intent requires manual review.",
        priority,
        requiresReview: true,
      };
    }

    if (confidence < settings.confidenceThreshold) {
      return {
        decisionType: DecisionType.pending_review,
        targetStatus: ConversationStatus.pending_review,
        wasAutoSent: false,
        ruleMatched: "below_confidence_threshold",
        notes: `Confidence ${confidence.toFixed(2)} is below threshold ${settings.confidenceThreshold.toFixed(2)}.`,
        priority,
        requiresReview: true,
      };
    }

    if (!businessHours.inBusinessHours) {
      return {
        decisionType: DecisionType.delayed_after_hours,
        targetStatus: ConversationStatus.auto_replied,
        wasAutoSent: true,
        ruleMatched: "after_hours_safe_auto_reply",
        notes: "Safe inquiry auto-replied outside business hours.",
        priority,
        requiresReview: false,
      };
    }

    return {
      decisionType: DecisionType.auto_reply,
      targetStatus: ConversationStatus.auto_replied,
      wasAutoSent: true,
      ruleMatched: "safe_intent_auto_reply",
      notes: "Safe inquiry met the confidence threshold.",
      priority,
      requiresReview: false,
    };
  }

  getPriorityForIntent(intent: InquiryIntentValue) {
    if (intent === InquiryIntent.complaint) {
      return ConversationPriority.urgent;
    }

    if (intent === InquiryIntent.refund_request || intent === InquiryIntent.order_issue) {
      return ConversationPriority.high;
    }

    if (intent === InquiryIntent.unknown) {
      return ConversationPriority.medium;
    }

    return ConversationPriority.low;
  }
}
