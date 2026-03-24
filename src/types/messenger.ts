export interface MessengerWebhookPayload {
  object?: string;
  entry?: MessengerWebhookEntry[];
}

export interface MessengerWebhookEntry {
  id?: string;
  time?: number;
  messaging?: MessengerWebhookEvent[];
}

export interface MessengerWebhookEvent {
  sender?: {
    id?: string;
  };
  recipient?: {
    id?: string;
  };
  timestamp?: number;
  message?: {
    mid?: string;
    text?: string;
    is_echo?: boolean;
    attachments?: Array<{
      type?: string;
      payload?: Record<string, unknown>;
    }>;
  };
}

export interface MessengerSendApiResponse {
  recipient_id?: string;
  message_id?: string;
  error?: {
    message?: string;
    type?: string;
    code?: number;
    error_subcode?: number;
    fbtrace_id?: string;
  };
}
