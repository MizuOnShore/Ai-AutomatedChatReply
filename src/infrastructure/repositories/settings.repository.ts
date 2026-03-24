import type { DatabaseClient, SystemSetting } from "../../types/prisma.js";
import { Prisma } from "../../types/prisma.js";

export type SettingsUpsertInput = {
  autoReplyEnabled: boolean;
  confidenceThreshold: number;
  businessHoursStart: string;
  businessHoursEnd: string;
  timezone: string;
  aiProvider: string;
  escalationRules?: Prisma.InputJsonValue;
};

export class SettingsRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async findByBusinessId(businessId: string): Promise<SystemSetting | null> {
    return this.prisma.systemSetting.findUnique({
      where: { businessId },
    });
  }

  async upsert(businessId: string, data: SettingsUpsertInput): Promise<SystemSetting> {
    return this.prisma.systemSetting.upsert({
      where: { businessId },
      update: data,
      create: {
        businessId,
        ...data,
      },
    });
  }
}
