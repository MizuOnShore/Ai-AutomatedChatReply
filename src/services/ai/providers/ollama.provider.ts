import { env } from "../../../core/config/env.js";
import type {
  AIProvider,
  ProviderGenerationResult,
  ProviderHealthResult,
} from "./ai-provider.interface.js";

interface OllamaGenerateResponse {
  model?: string;
  response?: string;
  error?: string;
}

export class OllamaProvider implements AIProvider {
  readonly name = "ollama";

  async generate(prompt: string): Promise<ProviderGenerationResult> {
    const startedAt = Date.now();
    const response = await fetch(`${env.ai.ollamaBaseUrl}/api/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: env.ai.model,
        prompt,
        stream: false,
      }),
      signal: AbortSignal.timeout(env.ai.timeoutMs),
    });

    if (!response.ok) {
      throw new Error(`Ollama request failed with status ${response.status}.`);
    }

    const payload = (await response.json()) as OllamaGenerateResponse;

    if (payload.error) {
      throw new Error(payload.error);
    }

    const rawText = typeof payload.response === "string" ? payload.response : "";

    if (!rawText.trim()) {
      throw new Error("Ollama returned an empty response.");
    }

    return {
      provider: this.name,
      model: payload.model ?? env.ai.model,
      rawText,
      latencyMs: Date.now() - startedAt,
    };
  }

  async checkHealth(): Promise<ProviderHealthResult> {
    const startedAt = Date.now();

    try {
      const response = await fetch(`${env.ai.ollamaBaseUrl}/api/tags`, {
        signal: AbortSignal.timeout(Math.min(env.ai.timeoutMs, 5000)),
      });

      return {
        provider: this.name,
        available: response.ok,
        latencyMs: Date.now() - startedAt,
        details: response.ok
          ? "Ollama API responded successfully."
          : `Ollama health check returned ${response.status}.`,
      };
    } catch (error) {
      return {
        provider: this.name,
        available: false,
        latencyMs: Date.now() - startedAt,
        details: error instanceof Error ? error.message : "Unknown Ollama connectivity error.",
      };
    }
  }
}
