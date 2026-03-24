import { env } from "../../core/config/env.js";
import { normalizeWhitespace } from "../../utils/text.js";
import type { AIProviderResult, AIReplyContext } from "../../types/workflow.js";
import type { AIProvider, ProviderHealthResult } from "./providers/ai-provider.interface.js";
import { PromptBuilderService } from "./prompt-builder.service.js";

export class AIService {
  constructor(
    private readonly promptBuilder: PromptBuilderService,
    private readonly ollamaProvider: AIProvider,
    private readonly mockProvider: AIProvider,
  ) {}

  async generateReply(
    context: AIReplyContext,
    preferredProviderName?: string,
  ): Promise<AIProviderResult> {
    const prompt = this.promptBuilder.buildCustomerReplyPrompt(context);
    const provider = this.selectPrimaryProvider(preferredProviderName);

    try {
      const result = await provider.generate(prompt);

      return {
        provider: result.provider,
        model: result.model,
        prompt,
        rawResponse: result.rawText,
        cleanedReply: normalizeWhitespace(result.rawText),
        fallbackUsed: false,
        latencyMs: result.latencyMs,
        success: true,
      };
    } catch (error) {
      if (!env.ai.fallbackToMock || provider.name === this.mockProvider.name) {
        throw error;
      }

      const fallbackResult = await this.mockProvider.generate(prompt);
      const errorMessage = error instanceof Error ? error.message : "Unknown AI provider error.";

      return {
        provider: fallbackResult.provider,
        model: fallbackResult.model,
        prompt,
        rawResponse: fallbackResult.rawText,
        cleanedReply: normalizeWhitespace(fallbackResult.rawText),
        fallbackUsed: true,
        latencyMs: fallbackResult.latencyMs,
        success: true,
        errorMessage,
      };
    }
  }

  async checkConfiguredProvider(providerName?: string): Promise<ProviderHealthResult> {
    const provider = this.selectPrimaryProvider(providerName);
    return provider.checkHealth();
  }

  async checkOllamaHealth(): Promise<ProviderHealthResult> {
    return this.ollamaProvider.checkHealth();
  }

  private selectPrimaryProvider(providerName?: string): AIProvider {
    const resolvedProvider = (providerName ?? env.ai.provider).toLowerCase();
    return resolvedProvider === "ollama" ? this.ollamaProvider : this.mockProvider;
  }
}
