import { env } from "../core/config/env.js";
import { prisma } from "../infrastructure/database/prisma.js";
import { AIService } from "./ai/ai.service.js";
import { ChannelDeliveryService } from "./channels/channel-delivery.service.js";

export class HealthService {
  constructor(
    private readonly aiService: AIService,
    private readonly channelDeliveryService: ChannelDeliveryService,
  ) {}

  getApiHealth() {
    return {
      status: "ok",
      environment: env.app.nodeEnv,
      timestamp: new Date().toISOString(),
    };
  }

  async getDatabaseHealth() {
    await prisma.$queryRawUnsafe("SELECT 1");

    return {
      status: "ok",
      provider: "postgresql",
      timestamp: new Date().toISOString(),
    };
  }

  async getOllamaHealth() {
    const health = await this.aiService.checkOllamaHealth();

    return {
      ...health,
      timestamp: new Date().toISOString(),
    };
  }

  async getMessengerHealth() {
    const health = await this.channelDeliveryService.getMessengerHealth();

    return {
      ...health,
      verifyTokenConfigured: Boolean(env.messenger.verifyToken),
      appSecretConfigured: Boolean(env.messenger.appSecret),
      timestamp: new Date().toISOString(),
    };
  }
}
