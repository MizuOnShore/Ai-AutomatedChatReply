import { ArrowUpRight, MessageSquareText, ShieldCheck } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { websiteChatApi } from '@/lib/website-chat-api';
import { cn, formatConfidence } from '@/lib/utils';
import type { WebsiteChatMessage, WebsiteChatReplyResult } from '@/types/domain';

const suggestedPrompts = [
  'Do you have wireless mouse available?',
  'Where is your store located?',
  'My order has issue.',
];

function createOptimisticMessage(body: string): WebsiteChatMessage {
  return {
    id: `local-${Date.now()}`,
    role: 'customer',
    body,
    sentAt: 'Sending...',
  };
}

export function WebsiteChatPage() {
  const [customerName, setCustomerName] = useState('');
  const [conversationId, setConversationId] = useState('');
  const [messages, setMessages] = useState<WebsiteChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [statusNote, setStatusNote] = useState(
    'Website chat is connected to the live automation backend.',
  );
  const [lastReplyMeta, setLastReplyMeta] = useState<WebsiteChatReplyResult | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  async function loadConversation(nextConversationId: string, reportError = true) {
    try {
      const nextMessages = await websiteChatApi.getConversation(nextConversationId);
      setMessages(nextMessages);
    } catch (requestError) {
      if (!reportError) {
        return;
      }

      setError(
        requestError instanceof Error ? requestError.message : 'Unable to refresh the website chat.',
      );
    }
  }

  useEffect(() => {
    const identity = websiteChatApi.getIdentity();
    setCustomerName(identity.customerName);

    if (identity.conversationId) {
      setConversationId(identity.conversationId);
      void loadConversation(identity.conversationId);
    }
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, isSending]);

  useEffect(() => {
    if (!conversationId) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void loadConversation(conversationId, false);
    }, 4000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [conversationId]);

  async function handleSendMessage(message: string) {
    const trimmedMessage = message.trim();

    if (!trimmedMessage || isSending) {
      return;
    }

    setIsSending(true);
    setError(null);
    setMessages((current) => [...current, createOptimisticMessage(trimmedMessage)]);
    setDraft('');

    try {
      const result = await websiteChatApi.sendMessage({
        customerName,
        message: trimmedMessage,
      });

      setConversationId(result.conversationId);
      setLastReplyMeta(result);
      setStatusNote(
        result.status === 'auto-replied'
          ? 'Answered automatically from the live automation workflow.'
          : 'Customer received an acknowledgement while the team reviews the request.',
      );
      await loadConversation(result.conversationId, false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to send the message.');
      setMessages((current) => current.filter((item) => item.sentAt !== 'Sending...'));
    } finally {
      setIsSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void handleSendMessage(draft);
  }

  return (
    <div className="min-h-screen bg-[var(--app-bg)] px-4 py-4 sm:px-6 sm:py-6">
      <div className="mx-auto flex max-w-7xl items-center justify-between border-b border-stone-200 pb-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-400">RelayDesk</p>
          <h1 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-stone-950">
            Website chat
          </h1>
        </div>

        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--brand)]"
        >
          Open operator workspace
          <ArrowUpRight className="size-4" />
        </Link>
      </div>

      <div className="mx-auto mt-6 grid max-w-7xl gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="space-y-6 border border-stone-200 bg-white px-5 py-5">
          <section className="space-y-3">
            <div className="flex items-center gap-3 text-stone-900">
              <ShieldCheck className="size-4 text-[var(--brand)]" />
              <p className="text-sm font-medium">Live website reply flow</p>
            </div>
            <p className="text-sm leading-6 text-stone-600">
              This page posts directly to the backend intake pipeline. Safe inquiries are answered
              automatically. Higher-risk inquiries receive a customer acknowledgement and stay in
              the review queue for staff.
            </p>
          </section>

          <section className="border-t border-stone-200 pt-5">
            <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">
              Suggested prompts
            </p>
            <div className="mt-3 space-y-2">
              {suggestedPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setDraft(prompt)}
                  className="w-full border border-stone-200 px-3 py-3 text-left text-sm text-stone-700 transition hover:border-stone-300 hover:bg-stone-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </section>

          <section className="border-t border-stone-200 pt-5 text-sm">
            <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Last routing</p>
            {lastReplyMeta ? (
              <div className="mt-3 space-y-3 text-stone-600">
                <div className="flex items-center justify-between gap-3">
                  <span>Intent</span>
                  <span className="font-medium text-stone-900">{lastReplyMeta.detectedIntent}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span>Decision</span>
                  <span className="font-medium text-stone-900">{lastReplyMeta.decision}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span>Confidence</span>
                  <span className="font-medium text-stone-900">
                    {formatConfidence(lastReplyMeta.confidence)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-3 leading-6 text-stone-500">
                Send a message to see how the live automation route handled it.
              </p>
            )}
          </section>
        </aside>

        <section className="flex min-h-[720px] flex-col border border-stone-200 bg-white">
          <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
            <div>
              <p className="text-sm font-semibold text-stone-950">Customer support chat</p>
              <p className="mt-1 text-sm text-stone-500">{statusNote}</p>
            </div>

            <div className="flex items-center gap-2 text-xs text-stone-500">
              <span className="size-2 rounded-full bg-emerald-500" />
              Live backend
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-5">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <MessageSquareText className="size-9 text-stone-300" />
                <p className="mt-4 text-lg font-medium text-stone-900">Start a conversation</p>
                <p className="mt-2 max-w-md text-sm leading-6 text-stone-500">
                  Ask about pricing, availability, store location, or order issues. The backend
                  will classify the intent and answer through the website chat flow.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      'flex',
                      message.role === 'customer' ? 'justify-end' : 'justify-start',
                    )}
                  >
                    <div
                      className={cn(
                        'max-w-[78%] px-4 py-3',
                        message.role === 'customer'
                          ? 'bg-[var(--brand)] text-white'
                          : 'border border-stone-200 bg-white text-stone-900',
                      )}
                    >
                      <p className="text-sm leading-6">{message.body}</p>
                      <p
                        className={cn(
                          'mt-2 text-[11px]',
                          message.role === 'customer' ? 'text-white/70' : 'text-stone-400',
                        )}
                      >
                        {message.sentAt}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={endRef} />
              </div>
            )}
          </div>

          <div className="border-t border-stone-200 px-5 py-4">
            <form className="space-y-3" onSubmit={handleSubmit}>
              <div className="grid gap-3 sm:grid-cols-[220px_minmax(0,1fr)]">
                <input
                  value={customerName}
                  onChange={(event) => {
                    const nextName = event.target.value;
                    setCustomerName(nextName);
                    websiteChatApi.setCustomerName(nextName);
                  }}
                  placeholder="Your name"
                  className="w-full border border-stone-200 bg-white px-3 py-3 text-sm text-stone-800 outline-none transition focus:border-[var(--brand)]"
                />
                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  rows={3}
                  placeholder="Type your message"
                  className="w-full resize-none border border-stone-200 bg-white px-3 py-3 text-sm text-stone-800 outline-none transition focus:border-[var(--brand)]"
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  {error ? <p className="text-sm text-rose-600">{error}</p> : null}
                  {!error ? (
                    <p className="text-xs text-stone-400">
                      Conversation history stays in this browser so the same visitor can continue
                      the thread.
                    </p>
                  ) : null}
                </div>

                <button
                  type="submit"
                  disabled={isSending || !draft.trim()}
                  className="inline-flex items-center justify-center bg-[var(--brand)] px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
                >
                  {isSending ? 'Sending...' : 'Send message'}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
