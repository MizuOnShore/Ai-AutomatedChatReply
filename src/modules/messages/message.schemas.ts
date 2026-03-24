import { z } from "zod";
import { ChannelType, type ChannelTypeValue } from "../../types/prisma.js";

const channelValues = Object.values(ChannelType) as [ChannelTypeValue, ...ChannelTypeValue[]];

export const incomingMessageBodySchema = z.object({
  businessId: z.string().min(1).optional(),
  source: z.enum(channelValues),
  customerName: z.string().trim().min(1).max(120).optional(),
  customerIdentifier: z.string().trim().min(1).max(191),
  message: z.string().trim().min(1).max(5000),
  rawPayload: z.record(z.string(), z.unknown()).optional(),
}).strict();

export type IncomingMessageBody = z.infer<typeof incomingMessageBodySchema>;
