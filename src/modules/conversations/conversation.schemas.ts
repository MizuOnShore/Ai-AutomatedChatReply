import { z } from "zod";
import {
  ChannelType,
  ConversationStatus,
  type ChannelTypeValue,
  type ConversationStatusValue,
} from "../../types/prisma.js";

const statusValues = Object.values(ConversationStatus) as [
  ConversationStatusValue,
  ...ConversationStatusValue[],
];
const channelValues = Object.values(ChannelType) as [ChannelTypeValue, ...ChannelTypeValue[]];

export const conversationListQuerySchema = z.object({
  businessId: z.string().min(1).optional(),
  status: z.enum(statusValues).optional(),
  channelType: z.enum(channelValues).optional(),
  take: z.coerce.number().int().min(1).max(100).default(25),
}).strict();

export const conversationIdParamsSchema = z.object({
  id: z.string().min(1),
}).strict();

export const updateConversationStatusBodySchema = z.object({
  status: z.enum(statusValues),
  notes: z.string().trim().max(500).optional(),
}).strict();

export const generateReplyBodySchema = z.object({
  notes: z.string().trim().max(500).optional(),
}).strict();

export const approveReplyBodySchema = z.object({
  messageId: z.string().min(1).optional(),
  content: z.string().trim().min(1).max(5000).optional(),
  notes: z.string().trim().max(500).optional(),
}).strict();

export const editReplyBodySchema = z.object({
  content: z.string().trim().min(1).max(5000),
  notes: z.string().trim().max(500).optional(),
}).strict();

export const escalateConversationBodySchema = z.object({
  reason: z.string().trim().max(500).optional(),
}).strict();

export type ConversationListQuery = z.infer<typeof conversationListQuerySchema>;
export type ConversationIdParams = z.infer<typeof conversationIdParamsSchema>;
export type UpdateConversationStatusBody = z.infer<typeof updateConversationStatusBodySchema>;
export type GenerateReplyBody = z.infer<typeof generateReplyBodySchema>;
export type ApproveReplyBody = z.infer<typeof approveReplyBodySchema>;
export type EditReplyBody = z.infer<typeof editReplyBodySchema>;
export type EscalateConversationBody = z.infer<typeof escalateConversationBodySchema>;
