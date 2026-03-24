import type {
  ChannelTypeValue,
  ConversationPriorityValue,
  ConversationStatusValue,
  DecisionTypeValue,
  InquiryIntentValue,
  SenderTypeValue,
} from "./prisma.js";

export interface IncomingMessagePayload {
  businessId?: string;
  source: ChannelTypeValue;
  customerName?: string;
  customerIdentifier: string;
  message: string;
  rawPayload?: Record<string, unknown>;
}

export interface IntentClassificationResult {
  intent: InquiryIntentValue;
  confidence: number;
  reasoning: string;
  matchedKeywords: string[];
}

export interface RelevantKnowledgeEntry {
  id: string;
  question: string;
  answer: string;
  category: InquiryIntentValue;
  tags: string[];
  relevanceScore: number;
}

export interface BusinessHoursState {
  inBusinessHours: boolean;
  localTime: string;
  window: string;
}

export interface ConversationHistoryItem {
  senderType: SenderTypeValue;
  content: string;
  createdAt: Date;
}

export interface AIReplyContext {
  conversationId: string;
  businessName: string;
  businessTimezone: string;
  customerName?: string | null;
  intent: InquiryIntentValue;
  customerMessage: string;
  conversationHistory: ConversationHistoryItem[];
  knowledgeEntries: RelevantKnowledgeEntry[];
  outsideBusinessHours: boolean;
  businessHoursLabel: string;
}

export interface AIProviderResult {
  provider: string;
  model?: string;
  prompt: string;
  rawResponse: string;
  cleanedReply: string;
  fallbackUsed: boolean;
  latencyMs: number;
  success: boolean;
  errorMessage?: string;
}

export interface AutomationEvaluation {
  decisionType: DecisionTypeValue;
  targetStatus: ConversationStatusValue;
  wasAutoSent: boolean;
  ruleMatched: string;
  notes?: string;
  priority: ConversationPriorityValue;
  requiresReview: boolean;
}

export interface ProcessingResult {
  conversationId: string;
  status: ConversationStatusValue;
  intent: InquiryIntentValue;
  confidence: number;
  decisionType: DecisionTypeValue;
  reply: string;
  customerFacingReply: string;
  replySent: boolean;
  provider: string;
  fallbackUsed: boolean;
  kbMatches: RelevantKnowledgeEntry[];
  processingTimeMs: number;
}

export interface AnalyticsSummary {
  totalInquiries: number;
  totalConversations: number;
  autoReplyRate: number;
  escalationRate: number;
  averageProcessingTimeMs: number;
  pendingReviewCount: number;
}
