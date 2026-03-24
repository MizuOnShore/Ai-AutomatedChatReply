export {
  AnalyticsEventType,
  ChannelType,
  ConversationPriority,
  ConversationStatus,
  DecisionType,
  InquiryIntent,
  SenderType,
} from "../../generated/prisma/enums.js";

export type {
  AnalyticsEventType as AnalyticsEventTypeValue,
  ChannelType as ChannelTypeValue,
  ConversationPriority as ConversationPriorityValue,
  ConversationStatus as ConversationStatusValue,
  DecisionType as DecisionTypeValue,
  InquiryIntent as InquiryIntentValue,
  SenderType as SenderTypeValue,
} from "../../generated/prisma/enums.js";

export { Prisma } from "../../generated/prisma/client.js";

export type {
  AiGenerationLog,
  AnalyticsEvent,
  AutomationDecision,
  Business,
  ChannelIntegration,
  Conversation,
  InquiryClassification,
  KnowledgeBaseEntry,
  Message,
  PrismaClient,
  SystemSetting,
} from "../../generated/prisma/client.js";

import type { PrismaClient } from "../../generated/prisma/client.js";
import { Prisma } from "../../generated/prisma/client.js";

export type DatabaseClient = PrismaClient | Prisma.TransactionClient;
