import { formatClock, formatLabel } from '@/lib/utils';
import type {
  ApiConversation,
  ApiErrorResponse,
  ApiProcessingResult,
  ApiSuccessResponse,
} from '@/types/api';
import type { WebsiteChatMessage, WebsiteChatReplyResult } from '@/types/domain';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

const VISITOR_STORAGE_KEY = 'relaydesk-website-chat-visitor';
const NAME_STORAGE_KEY = 'relaydesk-website-chat-name';
const CONVERSATION_STORAGE_KEY = 'relaydesk-website-chat-conversation';

function createVisitorId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `website:${crypto.randomUUID()}`;
  }

  return `website:${Date.now().toString(36)}`;
}

function getVisitorId() {
  const stored = window.localStorage.getItem(VISITOR_STORAGE_KEY);

  if (stored) {
    return stored;
  }

  const visitorId = createVisitorId();
  window.localStorage.setItem(VISITOR_STORAGE_KEY, visitorId);
  return visitorId;
}

function setStoredCustomerName(name: string) {
  if (!name.trim()) {
    window.localStorage.removeItem(NAME_STORAGE_KEY);
    return;
  }

  window.localStorage.setItem(NAME_STORAGE_KEY, name.trim());
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);

  if (!headers.has('Content-Type') && init?.body) {
    headers.set('Content-Type', 'application/json');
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

function mapVisibleMessage(message: ApiConversation['messages'][number]): WebsiteChatMessage | null {
  if (message.isDraft || message.senderType === 'system') {
    return null;
  }

  return {
    id: message.id,
    role: message.senderType === 'customer' ? 'customer' : 'assistant',
    body: message.content,
    sentAt: formatClock(message.createdAt),
  };
}

export const websiteChatApi = {
  getIdentity() {
    return {
      customerIdentifier: getVisitorId(),
      customerName: window.localStorage.getItem(NAME_STORAGE_KEY) ?? '',
      conversationId: window.localStorage.getItem(CONVERSATION_STORAGE_KEY) ?? '',
    };
  },

  setCustomerName(name: string) {
    setStoredCustomerName(name);
  },

  async sendMessage(input: { customerName?: string; message: string }): Promise<WebsiteChatReplyResult> {
    const customerIdentifier = getVisitorId();

    if (input.customerName?.trim()) {
      setStoredCustomerName(input.customerName);
    }

    const result = await request<ApiProcessingResult>('/api/messages/incoming', {
      method: 'POST',
      body: JSON.stringify({
        source: 'website_chat',
        customerIdentifier,
        customerName: input.customerName?.trim() || undefined,
        message: input.message,
      }),
    });

    window.localStorage.setItem(CONVERSATION_STORAGE_KEY, result.conversationId);

    return {
      conversationId: result.conversationId,
      detectedIntent: formatLabel(result.intent),
      decision: formatLabel(result.decisionType),
      status:
        result.status === 'auto_replied'
          ? 'auto-replied'
          : result.status === 'pending_review'
            ? 'pending-review'
            : result.status,
      confidence: result.confidence,
      customerFacingReply: result.customerFacingReply,
      replySent: result.replySent,
      processingTimeMs: result.processingTimeMs,
    };
  },

  async getConversation(conversationId: string): Promise<WebsiteChatMessage[]> {
    const conversation = await request<ApiConversation>(`/api/conversations/${conversationId}`);

    return conversation.messages
      .map(mapVisibleMessage)
      .filter((message): message is WebsiteChatMessage => Boolean(message));
  },
};
