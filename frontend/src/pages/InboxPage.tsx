import { startTransition, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { useWorkspaceSearch } from '@/app/providers';
import { ContextPanel } from '@/components/ContextPanel';
import { ConversationList } from '@/components/ConversationList';
import { MessageThread } from '@/components/MessageThread';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useMockData } from '@/hooks/useMockData';
import { backendApi } from '@/lib/backend-api';
import { cn } from '@/lib/utils';
import type { ConversationFilter } from '@/types/domain';

export function InboxPage() {
  const navigate = useNavigate();
  const { conversationId } = useParams();
  const { query } = useWorkspaceSearch();
  const deferredSearch = useDeferredValue(query);
  const [activeFilter, setActiveFilter] = useState<ConversationFilter>('all');
  const [contextCollapsed, setContextCollapsed] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const { data, isLoading, error } = useMockData(
    () => backendApi.getInbox(activeFilter),
    [activeFilter, refreshKey],
  );

  const conversations = useMemo(() => {
    if (!data) {
      return [];
    }

    if (!deferredSearch.trim()) {
      return data;
    }

    return data.filter((conversation) =>
      `${conversation.customerName} ${conversation.subject} ${conversation.detectedIntent} ${conversation.channel}`
        .toLowerCase()
        .includes(deferredSearch.toLowerCase()),
    );
  }, [data, deferredSearch]);

  const selectedConversationId = conversations.some((item) => item.id === conversationId)
    ? conversationId
    : conversations[0]?.id;

  useEffect(() => {
    if (selectedConversationId && conversationId !== selectedConversationId) {
      navigate(`/inbox/${selectedConversationId}`, { replace: true });
    }
  }, [conversationId, navigate, selectedConversationId]);

  const selectedConversation = conversations.find((item) => item.id === selectedConversationId) ?? null;

  async function handleEscalate() {
    if (!selectedConversationId) {
      return;
    }

    await backendApi.escalateConversation(selectedConversationId, 'Escalated from inbox workspace.');
    setStatusMessage('Conversation escalated to human handling.');
    setRefreshKey((current) => current + 1);
  }

  if (isLoading) {
    return (
      <div className="grid min-h-[720px] gap-0 border border-stone-200 bg-white xl:grid-cols-[320px_minmax(0,1fr)_320px]">
        <div className="space-y-3 px-4 py-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <div className="space-y-4 border-l border-stone-200 px-5 py-5">
          <Skeleton className="h-16" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <div className="space-y-4 border-l border-stone-200 px-4 py-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-40" />
          <Skeleton className="h-28" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Inbox data is unavailable"
        description={error}
      />
    );
  }

  return (
    <div className="space-y-4">
      {statusMessage ? (
        <div className="border border-stone-200 bg-white px-4 py-3 text-sm text-[var(--brand)]">
          {statusMessage}
        </div>
      ) : null}

      <section
        className={cn(
          'grid min-h-[720px] overflow-hidden border border-stone-200 bg-white',
          contextCollapsed
            ? 'xl:grid-cols-[320px_minmax(0,1fr)_72px]'
            : 'xl:grid-cols-[320px_minmax(0,1fr)_320px]',
        )}
      >
        <div className="min-h-0">
          {conversations.length === 0 ? (
            <div className="px-4 py-4">
              <EmptyState
                title="No conversations in this queue"
                description="Change the active filter or clear the search to restore the current backend queue."
                actionLabel="Reset inbox"
                onAction={() => {
                  startTransition(() => setActiveFilter('all'));
                }}
              />
            </div>
          ) : (
            <ConversationList
              conversations={conversations}
              activeFilter={activeFilter}
              selectedConversationId={selectedConversationId}
              onFilterChange={(filter) => {
                startTransition(() => setActiveFilter(filter));
              }}
              onSelect={(id) => navigate(`/inbox/${id}`)}
            />
          )}
        </div>

        <div className="min-h-0 border-t border-stone-200 xl:border-l xl:border-t-0">
          {!selectedConversationId ? (
            <div className="px-5 py-5">
              <EmptyState
                title="Select a conversation to inspect"
                description="Choose a thread from the list to load message history and routing metadata."
              />
            </div>
          ) : selectedConversation ? (
            <MessageThread conversation={selectedConversation} />
          ) : (
            <div className="px-5 py-5">
              <EmptyState
                title="Conversation not found"
                description="The selected thread is no longer in the current filtered result set."
              />
            </div>
          )}
        </div>

        <div className="min-h-0 border-t border-stone-200 xl:border-t-0">
          {!selectedConversation ? (
            <div className="px-4 py-4">
              <EmptyState
                title="Conversation context will appear here"
                description="Customer metadata, intent confidence, and quick actions appear after you select a thread."
              />
            </div>
          ) : (
            <ContextPanel
              conversation={selectedConversation}
              collapsed={contextCollapsed}
              onToggle={() => setContextCollapsed((current) => !current)}
              onOpenReview={() => navigate(`/review/${selectedConversation.id}`)}
              onEscalate={handleEscalate}
            />
          )}
        </div>
      </section>
    </div>
  );
}
