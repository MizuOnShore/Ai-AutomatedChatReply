import type { Prisma } from "../types/prisma.js";
import type { BusinessSnapshot } from "../infrastructure/repositories/business.repository.js";
import {
  SettingsRepository,
  type SettingsUpsertInput,
} from "../infrastructure/repositories/settings.repository.js";

interface UpdateSettingsInput {
  autoReplyEnabled?: boolean;
  confidenceThreshold?: number;
  businessHoursStart?: string;
  businessHoursEnd?: string;
  timezone?: string;
  aiProvider?: string;
  escalationRules?: Record<string, unknown>;
}

export class SettingsService {
  constructor(private readonly settingsRepository: SettingsRepository) {}

  async getSettings(business: BusinessSnapshot) {
    const existing = await this.settingsRepository.findByBusinessId(business.id);

    if (existing) {
      return existing;
    }

    return this.settingsRepository.upsert(business.id, this.buildDefaultSettings(business));
  }

  async updateSettings(business: BusinessSnapshot, input: UpdateSettingsInput) {
    const current = await this.getSettings(business);

    const payload: SettingsUpsertInput = {
      autoReplyEnabled: input.autoReplyEnabled ?? current.autoReplyEnabled,
      confidenceThreshold: input.confidenceThreshold ?? current.confidenceThreshold,
      businessHoursStart: input.businessHoursStart ?? current.businessHoursStart,
      businessHoursEnd: input.businessHoursEnd ?? current.businessHoursEnd,
      timezone: input.timezone ?? current.timezone,
      aiProvider: input.aiProvider ?? current.aiProvider,
      escalationRules: (input.escalationRules ?? current.escalationRules ?? undefined) as
        | Prisma.InputJsonValue
        | undefined,
    };

    return this.settingsRepository.upsert(business.id, payload);
  }

  private buildDefaultSettings(business: BusinessSnapshot): SettingsUpsertInput {
    return {
      autoReplyEnabled: true,
      confidenceThreshold: 0.7,
      businessHoursStart: "09:00",
      businessHoursEnd: "18:00",
      timezone: business.timezone,
      aiProvider: "ollama",
      escalationRules: {
        escalateIntents: ["complaint", "refund_request"],
        reviewIntents: ["order_issue"],
      },
    };
  }
}
