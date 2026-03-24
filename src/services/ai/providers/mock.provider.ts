import { normalizeWhitespace } from "../../../utils/text.js";
import type {
  AIProvider,
  ProviderGenerationResult,
  ProviderHealthResult,
} from "./ai-provider.interface.js";

function buildMockReply(prompt: string): string {
  const intentMatch = prompt.match(/Intent:\s*([a-z_]+)/i)?.[1] ?? "unknown";

  switch (intentMatch) {
    case "pricing":
      return "Thanks for your inquiry. Our pricing depends on the product or bundle you need, and we can share the current rate right away based on availability.";
    case "product_availability":
      return "Thanks for checking in. We can confirm current stock for the item you need and recommend available alternatives if one variant is unavailable.";
    case "store_location":
      return "Thanks for reaching out. We can share our exact store address, pickup window, and nearby landmark to make your visit easier.";
    case "order_issue":
      return "We've noted your order concern. Please send your order number so the team can review the issue and update you as soon as possible.";
    case "complaint":
      return "We're sorry to hear about your experience. Please share the order details so our support team can review this properly and follow up.";
    case "refund_request":
      return "We've noted your refund request. Please send your order number and issue details so the team can review the request.";
    case "greeting":
      return "Hello. Thanks for reaching out. Let us know what you need and we'll do our best to help.";
    default:
      return "Thanks for your message. We've received your inquiry and the team will review the details shortly.";
  }
}

export class MockProvider implements AIProvider {
  readonly name = "mock";

  async generate(prompt: string): Promise<ProviderGenerationResult> {
    const startedAt = Date.now();
    const rawText = normalizeWhitespace(buildMockReply(prompt));

    return {
      provider: this.name,
      model: "rule-based-mock",
      rawText,
      latencyMs: Date.now() - startedAt,
    };
  }

  async checkHealth(): Promise<ProviderHealthResult> {
    return {
      provider: this.name,
      available: true,
      latencyMs: 0,
      details: "Mock provider is available.",
    };
  }
}
