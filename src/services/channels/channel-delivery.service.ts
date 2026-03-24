import type { ChannelTypeValue } from "../../types/prisma.js";
import { MetaMessengerService, type DeliveryReceipt } from "./meta-messenger.service.js";

export interface ChannelDeliveryResult extends DeliveryReceipt {}

export class ChannelDeliveryService {
  constructor(private readonly metaMessengerService: MetaMessengerService) {}

  async deliverText(
    channelType: ChannelTypeValue,
    recipientId: string,
    content: string,
  ): Promise<ChannelDeliveryResult> {
    switch (channelType) {
      case "messenger":
        return this.metaMessengerService.sendTextMessage(recipientId, content);
      case "website_chat":
        return {
          delivered: true,
          provider: "website_chat",
          recipientId,
        };
      default:
        return {
          delivered: false,
          provider: channelType,
          recipientId,
        };
    }
  }

  async getMessengerHealth() {
    return this.metaMessengerService.getHealth();
  }
}
