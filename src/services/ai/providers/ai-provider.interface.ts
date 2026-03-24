export interface ProviderGenerationResult {
  provider: string;
  model?: string;
  rawText: string;
  latencyMs: number;
}

export interface ProviderHealthResult {
  provider: string;
  available: boolean;
  latencyMs: number;
  details?: string;
}

export interface AIProvider {
  readonly name: string;
  generate(prompt: string): Promise<ProviderGenerationResult>;
  checkHealth(): Promise<ProviderHealthResult>;
}
