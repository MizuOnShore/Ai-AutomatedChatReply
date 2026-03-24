import { CircleDot, Filter } from 'lucide-react';

import { StatusBadge } from '@/components/ui/StatusBadge';
import { cn } from '@/lib/utils';
import type { ConversationFilter, ConversationRecord } from '@/types/domain';

const filterOptions: Array<{ label: string; value: ConversationFilter }> = [
  { label: 'All', value: 'all' },
  { label: 'Unread', value: 'unread' },
  { label: 'Urgent', value: 'urgent' },
  { label: 'Auto-replied', value: 'auto-replied' },
  { label: 'Review', value: 'review' },
];

interface ConversationListProps {
  conversations: ConversationRecord[];
  activeFilter: ConversationFilter;
  selectedConversationId?: string;
  onFilterChange: (filter: ConversationFilter) => void;
  onSelect: (conversationId: string) => void;
}

export function ConversationList({
  conversations,
  activeFilter,
  selectedConversationId,
  onFilterChange,
  onSelect,
}: ConversationListProps) {
  return (
    <section className="flex h-full min-h-0 flex-col border-r border-stone-200 bg-white">
      <div className="border-b border-stone-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-stone-900">Conversations</p>
            <p className="text-xs text-stone-500">{conversations.length} visible in queue</p>
          </div>
          <Filter className="size-4 text-stone-400" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {filterOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => onFilterChange(option.value)}
              className={cn(
                'rounded-md border px-2.5 py-1 text-[11px] font-medium transition',
                activeFilter === option.value
                  ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                  : 'border-stone-200 bg-white text-stone-600 hover:text-stone-900',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {conversations.map((conversation) => (
          <button
            key={conversation.id}
            type="button"
            onClick={() => onSelect(conversation.id)}
            className={cn(
              'flex w-full flex-col gap-2 border-b border-stone-200 px-4 py-3 text-left transition hover:bg-stone-50',
              selectedConversationId === conversation.id && 'bg-stone-50',
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-medium text-stone-900">{conversation.customerName}</p>
                  {conversation.unread ? <CircleDot className="size-3.5 fill-[var(--brand)] text-[var(--brand)]" /> : null}
                </div>
                <p className="truncate text-xs uppercase tracking-[0.18em] text-stone-400">{conversation.channel}</p>
              </div>
              <span className="shrink-0 text-xs text-stone-400">{conversation.lastActivityAt}</span>
            </div>
            <div>
              <p className="truncate text-sm text-stone-800">{conversation.subject}</p>
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-stone-500">{conversation.preview}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                label={conversation.status.replace('-', ' ')}
                tone={
                  conversation.status === 'pending-review'
                    ? 'brand'
                    : conversation.status === 'auto-replied'
                      ? 'success'
                      : conversation.status === 'escalated'
                        ? 'danger'
                        : 'neutral'
                }
              />
              <span className="text-xs text-stone-400">{conversation.detectedIntent}</span>
              {conversation.urgent ? <StatusBadge label="Urgent" tone="brand" /> : null}
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
