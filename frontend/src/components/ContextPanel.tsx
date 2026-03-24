import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  MessageSquareShare,
  Sparkles,
  TriangleAlert,
} from 'lucide-react';

import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatConfidence } from '@/lib/utils';
import type { ConversationRecord } from '@/types/domain';

interface ContextPanelProps {
  conversation: ConversationRecord;
  collapsed: boolean;
  onToggle: () => void;
  onOpenReview: () => void;
  onEscalate: () => void;
}

export function ContextPanel({
  conversation,
  collapsed,
  onToggle,
  onOpenReview,
  onEscalate,
}: ContextPanelProps) {
  const canReview = conversation.status === 'pending-review';

  if (collapsed) {
    return (
      <aside className="flex h-full flex-col items-center gap-4 border-l border-stone-200 bg-white px-3 py-4">
        <button
          type="button"
          onClick={onToggle}
          className="rounded-md border border-stone-200 p-2 text-stone-500"
          aria-label="Expand context panel"
        >
          <ChevronLeft className="size-4" />
        </button>
        <div className="flex flex-1 flex-col items-center gap-3 text-stone-400">
          <Sparkles className="size-4" />
          <Clock3 className="size-4" />
          <TriangleAlert className="size-4" />
        </div>
      </aside>
    );
  }

  return (
    <aside className="flex h-full flex-col border-l border-stone-200 bg-white">
      <div className="flex items-center justify-between border-b border-stone-200 px-4 py-4">
        <div>
          <p className="text-sm font-semibold text-stone-900">Context</p>
          <p className="text-xs text-stone-500">Live backend metadata</p>
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="rounded-md border border-stone-200 p-2 text-stone-500"
          aria-label="Collapse context panel"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
        <section>
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Customer</p>
          <div className="mt-3 space-y-2 text-sm text-stone-600">
            <p className="font-medium text-stone-900">{conversation.customer.name}</p>
            <p>{conversation.customer.identifier}</p>
            <p>{conversation.customer.channel}</p>
            <p>Opened {conversation.customer.openedAt}</p>
            <p className="text-stone-500">Updated {conversation.customer.updatedAt}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              {conversation.customer.tags.map((tag) => (
                <StatusBadge key={tag} label={tag} />
              ))}
            </div>
          </div>
        </section>

        <section>
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Intent</p>
          <div className="mt-3 border border-stone-200 bg-stone-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-stone-900">{conversation.detectedIntent}</p>
                <p className="mt-1 text-xs text-stone-500">Detected from the latest customer turns</p>
              </div>
              <StatusBadge
                label={formatConfidence(conversation.confidence)}
                tone={conversation.confidenceBand === 'high' ? 'brand' : 'neutral'}
              />
            </div>
            <div className="mt-4 h-2 rounded-full bg-white">
              <div
                className="h-2 rounded-full bg-[var(--brand)]"
                style={{ width: `${conversation.confidence * 100}%` }}
              />
            </div>
          </div>
        </section>

        <section>
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Quick actions</p>
          <div className="mt-3 space-y-2">
            <button
              type="button"
              onClick={onOpenReview}
              disabled={!canReview}
              className="flex w-full items-center justify-between rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700 transition hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {canReview ? 'Review AI draft' : 'No review pending'}
              <MessageSquareShare className="size-4 text-[var(--brand)]" />
            </button>
            <button
              type="button"
              onClick={onEscalate}
              className="flex w-full items-center justify-between rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700 transition hover:text-stone-900"
            >
              Escalate thread
              <CircleAlert className="size-4" />
            </button>
          </div>
        </section>

        <section className="border-t border-stone-200 pt-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Routing</p>
          <p className="mt-2 text-sm font-medium text-stone-900">{conversation.responseSla}</p>
          <p className="mt-1 text-sm text-stone-500">Assigned to {conversation.assignedTeam}</p>
          <p className="mt-1 text-sm text-stone-500">Decision {conversation.latestDecision}</p>
        </section>
      </div>
    </aside>
  );
}
