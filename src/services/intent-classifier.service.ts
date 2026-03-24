import { InquiryIntent, type InquiryIntentValue } from "../types/prisma.js";
import type { IntentClassificationResult } from "../types/workflow.js";

const intentKeywordMap: Record<InquiryIntentValue, string[]> = {
  [InquiryIntent.product_availability]: [
    "available",
    "availability",
    "stock",
    "inventory",
    "have",
    "in stock",
  ],
  [InquiryIntent.pricing]: ["price", "pricing", "cost", "how much", "rate", "quote"],
  [InquiryIntent.store_location]: ["location", "address", "where", "branch", "pickup"],
  [InquiryIntent.order_issue]: [
    "order",
    "delayed",
    "tracking",
    "package",
    "delivery",
    "arrived",
    "status",
  ],
  [InquiryIntent.complaint]: [
    "complaint",
    "damaged",
    "bad",
    "broken",
    "disappointed",
    "poor",
    "issue",
  ],
  [InquiryIntent.refund_request]: ["refund", "return", "money back", "cancel", "reimburse"],
  [InquiryIntent.greeting]: ["hello", "hi", "good morning", "good afternoon", "good evening", "hey"],
  [InquiryIntent.unknown]: [],
};

export class IntentClassifierService {
  classify(message: string): IntentClassificationResult {
    const normalizedMessage = message.toLowerCase();
    const scores = Object.entries(intentKeywordMap)
      .filter(([intent]) => intent !== InquiryIntent.unknown)
      .map(([intent, keywords]) => {
        const matches = keywords.filter((keyword) => normalizedMessage.includes(keyword));

        return {
          intent: intent as InquiryIntentValue,
          matches,
          score: matches.length,
        };
      })
      .sort((left, right) => right.score - left.score);

    const winner = scores[0];

    if (!winner || winner.score === 0) {
      return {
        intent: InquiryIntent.unknown,
        confidence: 0.35,
        reasoning: "No strong keyword matches found; defaulted to unknown intent.",
        matchedKeywords: [],
      };
    }

    const greetingOnly =
      winner.intent === InquiryIntent.greeting &&
      normalizedMessage.split(" ").length <= 6 &&
      winner.matches.length >= 1;

    const confidence = greetingOnly
      ? 0.97
      : Math.min(0.55 + winner.matches.length * 0.12, 0.96);

    return {
      intent: winner.intent,
      confidence,
      reasoning: `Matched keywords: ${winner.matches.join(", ")}.`,
      matchedKeywords: winner.matches,
    };
  }
}
