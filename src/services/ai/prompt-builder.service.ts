import type { AIReplyContext } from "../../types/workflow.js";

export class PromptBuilderService {
  buildCustomerReplyPrompt(context: AIReplyContext): string {
    const knowledgeBaseSection =
      context.knowledgeEntries.length > 0
        ? context.knowledgeEntries
            .map(
              (entry, index) =>
                `${index + 1}. [${entry.category}] Q: ${entry.question}\nA: ${entry.answer}\nTags: ${entry.tags.join(", ")}`,
            )
            .join("\n\n")
        : "No matching FAQ entries were found. Use only the provided conversation context.";

    const conversationHistory = context.conversationHistory
      .slice(-8)
      .map(
        (item) =>
          `- ${item.senderType.toUpperCase()} (${item.createdAt.toISOString()}): ${item.content}`,
      )
      .join("\n");

    const afterHoursInstruction = context.outsideBusinessHours
      ? `Mention that the message was received outside business hours (${context.businessHoursLabel} ${context.businessTimezone}) and that a follow-up may happen in the next business window.`
      : "Do not mention business hours unless directly relevant.";

    return `
You are an AI customer support assistant for ${context.businessName}, a small business.

Business timezone: ${context.businessTimezone}
Intent: ${context.intent}
Customer name: ${context.customerName ?? "Customer"}
${afterHoursInstruction}

Instructions:
- Reply in 2 to 4 short sentences.
- Be polite, clear, and helpful.
- Do not invent policies, promotions, or inventory.
- If the issue needs manual review, acknowledge it and ask for the exact details needed.
- Return only the reply text with no markdown or labels.

Knowledge base context:
${knowledgeBaseSection}

Recent conversation history:
${conversationHistory || "- No prior conversation history."}

Latest customer message:
${context.customerMessage}
`.trim();
  }
}
