export type NavigationKey =
  | 'dashboard'
  | 'inbox'
  | 'review'
  | 'analytics'
  | 'knowledge-base'
  | 'settings';

export type ConversationFilter = 'all' | 'unread' | 'urgent' | 'auto-replied' | 'review';
export type ConversationStatus = 'open' | 'auto-replied' | 'pending-review' | 'escalated' | 'closed';
export type MessageAuthor = 'customer' | 'ai' | 'human';
export type ConfidenceBand = 'high' | 'moderate' | 'watch';
export type KnowledgeBaseStatus = 'live' | 'inactive';

export interface AppUser {
  id: string;
  businessId: string;
  name: string;
  role: string;
  email: string;
  businessName: string;
}

export interface KPIStat {
  id: string;
  label: string;
  value: string;
  detail: string;
  delta?: string;
  trend?: 'up' | 'down' | 'steady';
}

export interface TrendPoint {
  label: string;
  value: number;
  secondaryValue?: number;
}

export interface ChannelStat {
  channel: string;
  value: number;
  secondaryValue?: number;
}

export interface ConversationMessage {
  id: string;
  author: MessageAuthor;
  body: string;
  sentAt: string;
  meta?: string;
  isDraft?: boolean;
}

export interface CustomerProfile {
  name: string;
  identifier: string;
  channel: string;
  priority: string;
  openedAt: string;
  updatedAt: string;
  tags: string[];
}

export interface ConversationRecord {
  id: string;
  customerName: string;
  channel: string;
  subject: string;
  preview: string;
  unread: boolean;
  urgent: boolean;
  status: ConversationStatus;
  priority: string;
  lastActivityAt: string;
  receivedAt: string;
  responseSla: string;
  assignedTeam: string;
  detectedIntent: string;
  latestDecision: string;
  latestDraftMessageId?: string;
  confidence: number;
  confidenceBand: ConfidenceBand;
  summary: string;
  aiDraft: string;
  messages: ConversationMessage[];
  customer: CustomerProfile;
}

export interface DashboardData {
  kpis: KPIStat[];
  responseTrend: TrendPoint[];
  recentConversations: ConversationRecord[];
  performanceInsight: {
    headline: string;
    narrative: string;
    recommendations: string[];
    automationMix: ChannelStat[];
  };
}

export interface ReviewSnapshot {
  id: string;
  conversationId: string;
  latestDraftMessageId?: string;
  customerName: string;
  channel: string;
  submittedAt: string;
  customerMessage: string;
  contextNotes: string[];
  detectedIntent: string;
  confidence: number;
  confidenceBand: ConfidenceBand;
  draftReply: string;
  escalationHint: string;
}

export interface AnalyticsSummary {
  headlineMetric: string;
  headlineLabel: string;
  trendPoints: TrendPoint[];
  throughputMetrics: KPIStat[];
  insightNarrative: string[];
  topCategories: Array<{
    category: string;
    share: string;
    volume: number;
    handling: string;
  }>;
  successRate: Array<{
    label: string;
    value: number;
    total: number;
  }>;
}

export interface KnowledgeBaseEntry {
  id: string;
  question: string;
  answer: string;
  category: string;
  status: KnowledgeBaseStatus;
  updatedAt: string;
  tags: string[];
}

export interface KnowledgeBaseSnapshot {
  categories: Array<{
    id: string;
    label: string;
    count: number;
  }>;
  entries: KnowledgeBaseEntry[];
}

export interface NotificationPreferences {
  escalationAlerts: boolean;
  reviewDigest: boolean;
  afterHoursEscalation: boolean;
}

export interface AutomationSettings {
  businessId: string;
  businessName: string;
  autoReplyEnabled: boolean;
  confidenceThreshold: number;
  businessHoursStart: string;
  businessHoursEnd: string;
  timezone: string;
  aiProvider: string;
  channels: Array<{
    id: string;
    label: string;
    status: 'connected' | 'staged';
  }>;
  notifications: NotificationPreferences;
  reviewIntents: string[];
  escalateIntents: string[];
}

export interface WebsiteChatMessage {
  id: string;
  role: 'customer' | 'assistant';
  body: string;
  sentAt: string;
}

export interface WebsiteChatReplyResult {
  conversationId: string;
  detectedIntent: string;
  decision: string;
  status: ConversationStatus;
  confidence: number;
  customerFacingReply: string;
  replySent: boolean;
  processingTimeMs: number;
}
