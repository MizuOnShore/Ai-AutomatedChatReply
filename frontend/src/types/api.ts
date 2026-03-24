export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta: {
    requestId?: string;
    timestamp: string;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta: {
    requestId?: string;
    timestamp: string;
  };
}

export interface ApiMessage {
  id: string;
  senderType: 'customer' | 'ai' | 'human_agent' | 'system';
  content: string;
  isDraft: boolean;
  metadataJson?: unknown;
  createdAt: string;
}

export interface ApiClassification {
  id: string;
  intent: string;
  confidence: number;
  reasoning: string;
  createdAt: string;
}

export interface ApiAutomationDecision {
  id: string;
  decisionType: string;
  aiConfidence: number;
  wasAutoSent: boolean;
  ruleMatched: string;
  notes?: string | null;
  processingTimeMs?: number | null;
  createdAt: string;
}

export interface ApiConversation {
  id: string;
  businessId: string;
  channelType: 'messenger' | 'instagram' | 'website_chat';
  customerName?: string | null;
  customerIdentifier: string;
  status: 'open' | 'auto_replied' | 'pending_review' | 'escalated' | 'closed';
  lastIntent: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  createdAt: string;
  updatedAt: string;
  messages: ApiMessage[];
  classifications: ApiClassification[];
  automationDecisions: ApiAutomationDecision[];
}

export interface ApiAnalyticsSummary {
  totalInquiries: number;
  totalConversations: number;
  autoReplyRate: number;
  escalationRate: number;
  averageProcessingTimeMs: number;
  pendingReviewCount: number;
}

export interface ApiIntentBreakdownRow {
  intent: string;
  count: number;
}

export interface ApiDecisionBreakdownRow {
  decisionType: string;
  count: number;
}

export interface ApiTimelineRow {
  label: string;
  date: string;
  avgProcessingTimeMs: number;
  decisionCount: number;
  autoReplies: number;
  escalations: number;
}

export interface ApiChannelBreakdownRow {
  channelType: string;
  total: number;
  autoReplied: number;
  successRate: number;
}

export interface ApiKnowledgeBaseEntry {
  id: string;
  question: string;
  answer: string;
  category: string;
  tags: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiChannelIntegration {
  id: string;
  channelType: string;
  isActive: boolean;
}

export interface ApiSystemSetting {
  id: string;
  businessId: string;
  autoReplyEnabled: boolean;
  confidenceThreshold: number;
  businessHoursStart: string;
  businessHoursEnd: string;
  timezone: string;
  aiProvider: string;
  escalationRules?: unknown;
  createdAt: string;
  updatedAt: string;
}

export interface ApiSettingsBundle {
  business: {
    id: string;
    name: string;
    timezone: string;
    channels: ApiChannelIntegration[];
  };
  settings: ApiSystemSetting;
}

export interface ApiHealthStatus {
  status: string;
  app: string;
  uptimeMs: number;
}

export interface ApiProcessingResult {
  conversationId: string;
  status: 'open' | 'auto_replied' | 'pending_review' | 'escalated' | 'closed';
  intent: string;
  confidence: number;
  decisionType: string;
  reply: string;
  customerFacingReply: string;
  replySent: boolean;
  provider: string;
  fallbackUsed: boolean;
  processingTimeMs: number;
}
