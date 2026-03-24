import { AUTH_STORAGE_KEY } from '@/app/providers';
import {
  formatChannelLabel,
  formatClock,
  formatConfidence,
  formatDateLabel,
  formatDateTimeLabel,
  formatDurationMinutes,
  formatLabel,
  getConfidenceBand,
} from '@/lib/utils';
import type {
  AnalyticsSummary,
  AppUser,
  AutomationSettings,
  ConversationFilter,
  ConversationMessage,
  ConversationRecord,
  DashboardData,
  KnowledgeBaseEntry,
  KnowledgeBaseSnapshot,
  ReviewSnapshot,
} from '@/types/domain';
import type {
  ApiAutomationDecision,
  ApiChannelBreakdownRow,
  ApiConversation,
  ApiDecisionBreakdownRow,
  ApiErrorResponse,
  ApiHealthStatus,
  ApiIntentBreakdownRow,
  ApiKnowledgeBaseEntry,
  ApiSettingsBundle,
  ApiSuccessResponse,
  ApiTimelineRow,
  ApiAnalyticsSummary,
} from '@/types/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

function getStoredBusinessId(): string | null {
  try {
    const stored = window.localStorage.getItem(AUTH_STORAGE_KEY);

    if (!stored) {
      return null;
    }

    const parsed = JSON.parse(stored) as Partial<AppUser>;
    return typeof parsed.businessId === 'string' ? parsed.businessId : null;
  } catch {
    return null;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  const storedBusinessId = getStoredBusinessId();

  if (!headers.has('Content-Type') && init?.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (storedBusinessId && !headers.has('x-business-id')) {
    headers.set('x-business-id', storedBusinessId);
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
    });
  } catch {
    throw new Error('Unable to reach the backend API. Start the server and verify the database connection.');
  }

  const payload = (await response.json()) as ApiSuccessResponse<T> | ApiErrorResponse;

  if (!response.ok || !payload.success) {
    const errorPayload = payload as ApiErrorResponse;
    throw new Error(errorPayload.error?.message ?? 'Request failed.');
  }

  return payload.data;
}

function parseMetadata(metadata: unknown): Record<string, unknown> | null {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return null;
  }

  return metadata as Record<string, unknown>;
}

function teamFromIntent(intent: string): string {
  switch (intent) {
    case 'order_issue':
    case 'refund_request':
    case 'complaint':
      return 'Support desk';
    case 'pricing':
      return 'Sales desk';
    case 'store_location':
    case 'product_availability':
      return 'Retail desk';
    default:
      return 'Operations';
  }
}

function statusFromBackend(status: ApiConversation['status']): ConversationRecord['status'] {
  switch (status) {
    case 'auto_replied':
      return 'auto-replied';
    case 'pending_review':
      return 'pending-review';
    default:
      return status;
  }
}

function buildStatusTone(status: ApiConversation['status']): string {
  switch (status) {
    case 'auto_replied':
      return 'Auto sent';
    case 'pending_review':
      return 'Needs approval';
    case 'escalated':
      return 'Escalated';
    case 'closed':
      return 'Closed';
    default:
      return 'Active';
  }
}

function buildSummary(conversation: ApiConversation): string {
  const latestCustomerMessage = conversation.messages.filter((message) => message.senderType === 'customer').at(-1);
  const latestDecision = conversation.automationDecisions[0];
  const latestClassification = conversation.classifications[0];

  return [
    latestCustomerMessage?.content ?? 'No customer message captured yet.',
    latestClassification ? `Intent: ${formatLabel(latestClassification.intent)}.` : null,
    latestDecision ? `Latest decision: ${formatLabel(latestDecision.decisionType)}.` : null,
  ]
    .filter(Boolean)
    .join(' ');
}

function buildSlaLabel(conversation: ApiConversation): string {
  if (conversation.status === 'escalated') {
    return 'Escalated';
  }

  if (conversation.status === 'auto_replied') {
    return 'On time';
  }

  if (conversation.priority === 'urgent') {
    return 'Immediate';
  }

  if (conversation.status === 'pending_review') {
    return 'Needs review';
  }

  return 'Active';
}

function buildTags(conversation: ApiConversation): string[] {
  return [
    formatLabel(conversation.priority),
    formatLabel(conversation.lastIntent),
    buildStatusTone(conversation.status),
  ];
}

function mapMessage(message: ApiConversation['messages'][number]): ConversationMessage {
  return {
    id: message.id,
    author:
      message.senderType === 'customer'
        ? 'customer'
        : message.senderType === 'ai'
          ? 'ai'
          : 'human',
    body: message.content,
    sentAt: formatClock(message.createdAt),
    meta:
      message.senderType === 'system'
        ? 'System event'
        : message.isDraft
          ? 'Draft'
          : undefined,
    isDraft: message.isDraft,
  };
}

function mapConversation(raw: ApiConversation): ConversationRecord {
  const latestCustomerMessage = raw.messages.filter((message) => message.senderType === 'customer').at(-1);
  const latestAiMessage = raw.messages.filter((message) => message.senderType === 'ai').at(-1);
  const latestDraftMessage = raw.messages.filter((message) => message.senderType === 'ai' && message.isDraft).at(-1);
  const latestClassification = raw.classifications[0];
  const latestDecision = raw.automationDecisions[0];
  const preview = latestCustomerMessage?.content ?? latestAiMessage?.content ?? 'No messages yet.';
  const subject = latestClassification
    ? `${formatLabel(latestClassification.intent)} inquiry`
    : 'Customer conversation';

  return {
    id: raw.id,
    customerName: raw.customerName ?? raw.customerIdentifier,
    channel: formatChannelLabel(raw.channelType),
    subject,
    preview,
    unread: raw.status === 'open' || raw.status === 'pending_review',
    urgent: raw.priority === 'high' || raw.priority === 'urgent',
    status: statusFromBackend(raw.status),
    priority: formatLabel(raw.priority),
    lastActivityAt: formatDateTimeLabel(raw.updatedAt),
    receivedAt: formatDateTimeLabel(raw.createdAt),
    responseSla: buildSlaLabel(raw),
    assignedTeam: teamFromIntent(raw.lastIntent),
    detectedIntent: formatLabel(latestClassification?.intent ?? raw.lastIntent),
    latestDecision: formatLabel(latestDecision?.decisionType ?? raw.status),
    latestDraftMessageId: latestDraftMessage?.id,
    confidence: latestClassification?.confidence ?? latestDecision?.aiConfidence ?? 0,
    confidenceBand: getConfidenceBand(latestClassification?.confidence ?? latestDecision?.aiConfidence ?? 0),
    summary: buildSummary(raw),
    aiDraft: latestDraftMessage?.content ?? latestAiMessage?.content ?? 'No AI draft available.',
    messages: raw.messages.map(mapMessage),
    customer: {
      name: raw.customerName ?? raw.customerIdentifier,
      identifier: raw.customerIdentifier,
      channel: formatChannelLabel(raw.channelType),
      priority: formatLabel(raw.priority),
      openedAt: formatDateTimeLabel(raw.createdAt),
      updatedAt: formatDateTimeLabel(raw.updatedAt),
      tags: buildTags(raw),
    },
  };
}

function mapReview(raw: ApiConversation): ReviewSnapshot {
  const conversation = mapConversation(raw);
  const latestCustomerMessage = raw.messages.filter((message) => message.senderType === 'customer').at(-1);

  return {
    id: `review-${raw.id}`,
    conversationId: raw.id,
    latestDraftMessageId: conversation.latestDraftMessageId,
    customerName: conversation.customerName,
    channel: conversation.channel,
    submittedAt: conversation.receivedAt,
    customerMessage: latestCustomerMessage?.content ?? conversation.preview,
    contextNotes: [
      `Priority: ${conversation.priority}`,
      `Current status: ${formatLabel(raw.status)}`,
      `Latest decision: ${conversation.latestDecision}`,
    ],
    detectedIntent: conversation.detectedIntent,
    confidence: conversation.confidence,
    confidenceBand: conversation.confidenceBand,
    draftReply: conversation.aiDraft,
    escalationHint:
      raw.lastIntent === 'complaint' || raw.lastIntent === 'refund_request'
        ? 'Escalate if the customer requests compensation, refund confirmation, or supervisor intervention.'
        : 'Escalate if the draft needs order verification, stock confirmation, or non-standard policy handling.',
  };
}

function mapKnowledgeEntry(entry: ApiKnowledgeBaseEntry): KnowledgeBaseEntry {
  return {
    id: entry.id,
    question: entry.question,
    answer: entry.answer,
    category: formatLabel(entry.category),
    status: entry.isActive ? 'live' : 'inactive',
    updatedAt: formatDateTimeLabel(entry.updatedAt),
    tags: entry.tags,
  };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

function parseNotificationPreferences(value: unknown) {
  const defaultNotifications = {
    escalationAlerts: true,
    reviewDigest: false,
    afterHoursEscalation: true,
  };

  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return defaultNotifications;
  }

  const record = value as Record<string, unknown>;

  return {
    escalationAlerts: isBoolean(record.escalationAlerts)
      ? record.escalationAlerts
      : defaultNotifications.escalationAlerts,
    reviewDigest: isBoolean(record.reviewDigest)
      ? record.reviewDigest
      : defaultNotifications.reviewDigest,
    afterHoursEscalation: isBoolean(record.afterHoursEscalation)
      ? record.afterHoursEscalation
      : defaultNotifications.afterHoursEscalation,
  };
}

function mapSettingsBundle(bundle: ApiSettingsBundle): AutomationSettings {
  const escalationRules = parseMetadata(bundle.settings.escalationRules);
  const notifications = parseNotificationPreferences(escalationRules?.notifications);
  const reviewIntents = isStringArray(escalationRules?.reviewIntents)
    ? escalationRules.reviewIntents
    : [];
  const escalateIntents = isStringArray(escalationRules?.escalateIntents)
    ? escalationRules.escalateIntents
    : [];

  return {
    businessId: bundle.business.id,
    businessName: bundle.business.name,
    autoReplyEnabled: bundle.settings.autoReplyEnabled,
    confidenceThreshold: bundle.settings.confidenceThreshold,
    businessHoursStart: bundle.settings.businessHoursStart,
    businessHoursEnd: bundle.settings.businessHoursEnd,
    timezone: bundle.settings.timezone,
    aiProvider: bundle.settings.aiProvider,
    channels: bundle.business.channels.map((channel) => ({
      id: channel.id,
      label: formatChannelLabel(channel.channelType),
      status: channel.isActive ? 'connected' : 'staged',
    })),
    notifications,
    reviewIntents: reviewIntents.map(formatLabel),
    escalateIntents: escalateIntents.map(formatLabel),
  };
}

function buildInsightNarrative(
  summary: ApiAnalyticsSummary,
  intents: ApiIntentBreakdownRow[],
  decisions: ApiDecisionBreakdownRow[],
  channels: ApiChannelBreakdownRow[],
) {
  const topIntent = intents[0];
  const topDecision = decisions[0];
  const strongestChannel = [...channels].sort((left, right) => right.successRate - left.successRate)[0];

  return [
    topIntent
      ? `${formatLabel(topIntent.intent)} is currently the highest-volume inquiry type in the live dataset.`
      : 'The backend does not yet have enough classified traffic to surface a dominant inquiry type.',
    topDecision
      ? `${formatLabel(topDecision.decisionType)} is the most common automation outcome right now.`
      : 'Automation decisions will appear here once the backend records live processing events.',
    strongestChannel
      ? `${formatChannelLabel(strongestChannel.channelType)} is leading with a ${Math.round(strongestChannel.successRate)}% auto-reply success rate.`
      : 'Channel-level automation rates will appear here when enough conversations are available.',
  ];
}

function mapDashboardData(
  summary: ApiAnalyticsSummary,
  timeline: ApiTimelineRow[],
  intents: ApiIntentBreakdownRow[],
  decisions: ApiDecisionBreakdownRow[],
  channels: ApiChannelBreakdownRow[],
  conversations: ApiConversation[],
): DashboardData {
  const pendingReviews = summary.pendingReviewCount;
  const autoReplies = Math.round(summary.autoReplyRate / 100 * Math.max(summary.totalConversations, 1));
  const topIntent = intents[0];
  const escalationCount = decisions.find((item) => item.decisionType === 'escalated')?.count ?? 0;

  return {
    kpis: [
      {
        id: 'inquiries',
        label: 'Inquiries',
        value: `${summary.totalInquiries}`,
        detail: 'Recorded intake events',
      },
      {
        id: 'auto-replies',
        label: 'Auto replies',
        value: `${autoReplies}`,
        detail: `${Math.round(summary.autoReplyRate)}% of automation decisions`,
      },
      {
        id: 'pending-review',
        label: 'Pending review',
        value: `${pendingReviews}`,
        detail: 'Awaiting human approval',
      },
      {
        id: 'escalations',
        label: 'Escalations',
        value: `${escalationCount}`,
        detail: 'Moved to human handling',
      },
      {
        id: 'response-time',
        label: 'Response time',
        value: formatDurationMinutes(summary.averageProcessingTimeMs),
        detail: 'Average processing time',
      },
    ],
    responseTrend: timeline.map((point) => ({
      label: point.label,
      value: Number((point.avgProcessingTimeMs / 60000).toFixed(1)),
      secondaryValue: point.decisionCount,
    })),
    recentConversations: conversations.map(mapConversation),
    performanceInsight: {
      headline: topIntent
        ? `${formatLabel(topIntent.intent)} is setting the pace for the queue.`
        : 'Live automation signals will appear here as the backend receives more traffic.',
      narrative:
        pendingReviews > 0
          ? `There are ${pendingReviews} conversations still waiting for human approval. The main pressure is coming from higher-risk intents and manual review rules.`
          : 'The current review queue is clear. Auto-replied conversations are moving through the system without manual intervention.',
      recommendations: [
        `Keep ${channels.length ? formatChannelLabel(channels[0].channelType) : 'the strongest channel'} on the fastest SLA lane for quick wins.`,
        'Tighten review rules only for high-risk intents instead of sending low-risk traffic into approval.',
        'Use the knowledge base to expand coverage for repeated order and location questions.',
      ],
      automationMix: channels.map((channel) => ({
        channel: formatChannelLabel(channel.channelType),
        value: Math.round(channel.successRate),
        secondaryValue: channel.total,
      })),
    },
  };
}

function mapAnalyticsData(
  summary: ApiAnalyticsSummary,
  timeline: ApiTimelineRow[],
  intents: ApiIntentBreakdownRow[],
  decisions: ApiDecisionBreakdownRow[],
  channels: ApiChannelBreakdownRow[],
): AnalyticsSummary {
  const topDecision = decisions[0];

  return {
    headlineMetric: `${Math.round(summary.autoReplyRate)}%`,
    headlineLabel: 'of decisions are auto-replied',
    trendPoints: timeline.map((point) => ({
      label: point.label,
      value: Number((point.avgProcessingTimeMs / 60000).toFixed(1)),
      secondaryValue: point.decisionCount,
    })),
    throughputMetrics: [
      {
        id: 'throughput-1',
        label: 'Total inquiries',
        value: `${summary.totalInquiries}`,
        detail: 'Tracked by analytics events',
      },
      {
        id: 'throughput-2',
        label: 'Conversations',
        value: `${summary.totalConversations}`,
        detail: 'Threads currently stored',
      },
      {
        id: 'throughput-3',
        label: 'Pending review',
        value: `${summary.pendingReviewCount}`,
        detail: 'Still need approval',
      },
      {
        id: 'throughput-4',
        label: 'Escalation rate',
        value: `${Math.round(summary.escalationRate)}%`,
        detail: topDecision ? `Most common outcome: ${formatLabel(topDecision.decisionType)}` : 'Awaiting more decisions',
      },
    ],
    insightNarrative: buildInsightNarrative(summary, intents, decisions, channels),
    topCategories: intents.slice(0, 5).map((item) => ({
      category: formatLabel(item.intent),
      share:
        summary.totalInquiries === 0
          ? '0%'
          : `${Math.round((item.count / summary.totalInquiries) * 100)}%`,
      volume: item.count,
      handling: item.intent === 'complaint' || item.intent === 'refund_request' ? 'Human-heavy' : 'Good automation fit',
    })),
    successRate: channels.map((item) => ({
      label: formatChannelLabel(item.channelType),
      value: Math.round(item.successRate),
      total: item.total,
    })),
  };
}

async function getSettingsBundle() {
  return request<ApiSettingsBundle>('/api/settings');
}

export const backendApi = {
  async login(email: string, password: string): Promise<AppUser> {
    if (!email.trim() || !password.trim()) {
      throw new Error('Enter your work email and password.');
    }

    await request<ApiHealthStatus>('/api/health');
    const bundle = await getSettingsBundle();

    return {
      id: `session-${bundle.business.id}`,
      businessId: bundle.business.id,
      name: email.split('@')[0].replace(/[._-]/g, ' '),
      role: 'Operations',
      email,
      businessName: bundle.business.name,
    };
  },

  async getDashboardData(): Promise<DashboardData> {
    const [summary, timeline, intents, decisions, channels, conversations] = await Promise.all([
      request<ApiAnalyticsSummary>('/api/analytics/summary'),
      request<ApiTimelineRow[]>('/api/analytics/timeline'),
      request<ApiIntentBreakdownRow[]>('/api/analytics/intents'),
      request<ApiDecisionBreakdownRow[]>('/api/analytics/decisions'),
      request<ApiChannelBreakdownRow[]>('/api/analytics/channels'),
      request<ApiConversation[]>('/api/conversations?take=8'),
    ]);

    return mapDashboardData(summary, timeline, intents, decisions, channels, conversations);
  },

  async getInbox(filter: ConversationFilter): Promise<ConversationRecord[]> {
    const statusQuery =
      filter === 'auto-replied'
        ? 'auto_replied'
        : filter === 'review'
          ? 'pending_review'
          : undefined;

    const conversations = await request<ApiConversation[]>(
      statusQuery ? `/api/conversations?status=${statusQuery}&take=50` : '/api/conversations?take=50',
    );

    return conversations
      .map(mapConversation)
      .filter((conversation) => {
        if (filter === 'unread') {
          return conversation.unread;
        }

        if (filter === 'urgent') {
          return conversation.urgent;
        }

        return true;
      });
  },

  async getConversation(id: string): Promise<ConversationRecord | null> {
    const conversation = await request<ApiConversation>(`/api/conversations/${id}`);
    return mapConversation(conversation);
  },

  async getReviewQueue(): Promise<ReviewSnapshot[]> {
    const queue = await request<ApiConversation[]>('/api/conversations/review-queue');
    return queue.map(mapReview);
  },

  async getReviewSnapshot(conversationId: string): Promise<ReviewSnapshot | null> {
    const conversation = await request<ApiConversation>(`/api/conversations/${conversationId}`);
    return mapReview(conversation);
  },

  async regenerateReply(conversationId: string): Promise<ReviewSnapshot | null> {
    await request(`/api/conversations/${conversationId}/generate-reply`, {
      method: 'POST',
      body: JSON.stringify({}),
    });

    return this.getReviewSnapshot(conversationId);
  },

  async approveReply(
    conversationId: string,
    content: string,
    latestDraftMessageId?: string,
    notes?: string,
  ): Promise<ConversationRecord | null> {
    const conversation = await request<ApiConversation>(`/api/conversations/${conversationId}/approve-reply`, {
      method: 'POST',
      body: JSON.stringify({
        messageId: latestDraftMessageId,
        content,
        notes,
      }),
    });

    return mapConversation(conversation);
  },

  async sendEditedReply(conversationId: string, content: string, notes?: string) {
    const conversation = await request<ApiConversation>(`/api/conversations/${conversationId}/edit-reply`, {
      method: 'POST',
      body: JSON.stringify({
        content,
        notes,
      }),
    });

    return mapConversation(conversation);
  },

  async escalateConversation(conversationId: string, reason?: string): Promise<ConversationRecord | null> {
    const conversation = await request<ApiConversation>(`/api/conversations/${conversationId}/escalate`, {
      method: 'POST',
      body: JSON.stringify({
        reason,
      }),
    });

    return mapConversation(conversation);
  },

  async getAnalyticsSummary(): Promise<AnalyticsSummary> {
    const [summary, timeline, intents, decisions, channels] = await Promise.all([
      request<ApiAnalyticsSummary>('/api/analytics/summary'),
      request<ApiTimelineRow[]>('/api/analytics/timeline'),
      request<ApiIntentBreakdownRow[]>('/api/analytics/intents'),
      request<ApiDecisionBreakdownRow[]>('/api/analytics/decisions'),
      request<ApiChannelBreakdownRow[]>('/api/analytics/channels'),
    ]);

    return mapAnalyticsData(summary, timeline, intents, decisions, channels);
  },

  async getKnowledgeBaseSnapshot(category = 'all'): Promise<KnowledgeBaseSnapshot> {
    const query =
      category === 'all'
        ? '/api/kb'
        : `/api/kb?category=${encodeURIComponent(category.toLowerCase().replace(/ /g, '_'))}`;
    const entries = await request<ApiKnowledgeBaseEntry[]>(query);

    const mappedEntries = entries.map(mapKnowledgeEntry);
    const categories = ['all', ...new Set(entries.map((entry) => entry.category))].map((value) => ({
      id: value,
      label: value === 'all' ? 'All entries' : formatLabel(value),
      count: value === 'all' ? entries.length : entries.filter((entry) => entry.category === value).length,
    }));

    return {
      categories,
      entries: mappedEntries,
    };
  },

  async updateKnowledgeBaseEntry(
    entryId: string,
    patch: Partial<Pick<KnowledgeBaseEntry, 'question' | 'answer' | 'status' | 'category'>>,
  ): Promise<KnowledgeBaseEntry | null> {
    const entry = await request<ApiKnowledgeBaseEntry>(`/api/kb/${entryId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        question: patch.question,
        answer: patch.answer,
        category: patch.category?.toLowerCase().replace(/ /g, '_'),
        isActive: patch.status ? patch.status === 'live' : undefined,
      }),
    });

    return mapKnowledgeEntry(entry);
  },

  async createKnowledgeBaseEntry(category: string): Promise<KnowledgeBaseEntry> {
    const entry = await request<ApiKnowledgeBaseEntry>('/api/kb', {
      method: 'POST',
      body: JSON.stringify({
        question: 'New response guideline',
        answer: 'Add the official answer here and publish it when the wording is ready for live use.',
        category: category.toLowerCase().replace(/ /g, '_'),
        tags: ['new'],
        isActive: true,
      }),
    });

    return mapKnowledgeEntry(entry);
  },

  async deactivateKnowledgeBaseEntry(entryId: string): Promise<KnowledgeBaseEntry | null> {
    const entry = await request<ApiKnowledgeBaseEntry>(`/api/kb/${entryId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        isActive: false,
      }),
    });

    return mapKnowledgeEntry(entry);
  },

  async getSettings(): Promise<AutomationSettings> {
    const bundle = await getSettingsBundle();
    return mapSettingsBundle(bundle);
  },

  async updateSettings(settings: AutomationSettings): Promise<AutomationSettings> {
    const bundle = await request<ApiSettingsBundle>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        autoReplyEnabled: settings.autoReplyEnabled,
        confidenceThreshold: settings.confidenceThreshold,
        businessHoursStart: settings.businessHoursStart,
        businessHoursEnd: settings.businessHoursEnd,
        timezone: settings.timezone,
        aiProvider: settings.aiProvider,
        escalationRules: {
          reviewIntents: settings.reviewIntents.map((intent) => intent.toLowerCase().replace(/ /g, '_')),
          escalateIntents: settings.escalateIntents.map((intent) => intent.toLowerCase().replace(/ /g, '_')),
          notifications: settings.notifications,
        },
      }),
    });

    return mapSettingsBundle(bundle);
  },
};
