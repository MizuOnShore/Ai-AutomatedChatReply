import { useDeferredValue, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { useWorkspaceSearch } from '@/app/providers';
import { ReplyEditor } from '@/components/ReplyEditor';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useMockData } from '@/hooks/useMockData';
import { backendApi } from '@/lib/backend-api';

export function ReviewPage() {
  const navigate = useNavigate();
  const { conversationId } = useParams();
  const { query } = useWorkspaceSearch();
  const deferredQuery = useDeferredValue(query);
  const [refreshKey, setRefreshKey] = useState(0);
  const [draft, setDraft] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  const { data: queueData, isLoading: queueLoading, error } = useMockData(
    () => backendApi.getReviewQueue(),
    [refreshKey],
  );

  const filteredQueue = (queueData ?? []).filter((item) => {
    if (!deferredQuery.trim()) {
      return true;
    }

    return `${item.customerName} ${item.detectedIntent} ${item.customerMessage}`
      .toLowerCase()
      .includes(deferredQuery.toLowerCase());
  });

  const selectedConversationId = filteredQueue.some((item) => item.conversationId === conversationId)
    ? conversationId
    : filteredQueue[0]?.conversationId;

  useEffect(() => {
    if (selectedConversationId && conversationId !== selectedConversationId) {
      navigate(`/review/${selectedConversationId}`, { replace: true });
    }
  }, [conversationId, navigate, selectedConversationId]);

  const { data: review, isLoading: reviewLoading } = useMockData(
    () =>
      selectedConversationId
        ? backendApi.getReviewSnapshot(selectedConversationId)
        : Promise.resolve(null),
    [selectedConversationId, refreshKey],
  );

  useEffect(() => {
    setDraft(review?.draftReply ?? '');
  }, [review?.draftReply]);

  async function handleSendEditedReply() {
    if (!selectedConversationId) {
      return;
    }

    setIsWorking(true);
    await backendApi.sendEditedReply(selectedConversationId, draft, 'Edited in review workspace.');
    setStatusMessage('Edited reply sent by a human operator.');
    setRefreshKey((current) => current + 1);
    navigate('/review', { replace: true });
    setIsWorking(false);
  }

  async function handleRegenerate() {
    if (!selectedConversationId) {
      return;
    }

    setIsWorking(true);
    const result = await backendApi.regenerateReply(selectedConversationId);
    setDraft(result?.draftReply ?? draft);
    setStatusMessage('Alternative draft generated from the backend.');
    setRefreshKey((current) => current + 1);
    setIsWorking(false);
  }

  async function handleApprove() {
    if (!selectedConversationId || !review) {
      return;
    }

    setIsWorking(true);
    await backendApi.approveReply(
      selectedConversationId,
      draft,
      review.latestDraftMessageId,
      draft !== review.draftReply ? 'Approved with inline edits.' : 'Approved from review workspace.',
    );
    setStatusMessage('Reply approved and sent.');
    setRefreshKey((current) => current + 1);
    navigate('/review', { replace: true });
    setIsWorking(false);
  }

  async function handleEscalate() {
    if (!selectedConversationId) {
      return;
    }

    setIsWorking(true);
    await backendApi.escalateConversation(selectedConversationId, 'Escalated from review workspace.');
    setStatusMessage('Conversation escalated for manual handling.');
    setRefreshKey((current) => current + 1);
    navigate('/review', { replace: true });
    setIsWorking(false);
  }

  if (queueLoading) {
    return (
      <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
        <Skeleton className="h-[640px]" />
        <Skeleton className="h-[640px]" />
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Review queue is unavailable"
        description={error}
      />
    );
  }

  if (!filteredQueue.length) {
    return (
      <EmptyState
        title="No replies need review right now"
        description="The backend queue is clear. New draft replies will appear here when an intent needs human approval."
        actionLabel="Open inbox"
        onAction={() => navigate('/inbox')}
      />
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="border border-stone-200 bg-white">
        <div className="border-b border-stone-200 px-4 py-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Pending queue</p>
          <p className="mt-2 text-lg font-semibold text-stone-900">{filteredQueue.length} items awaiting decision</p>
        </div>

        <div className="max-h-[720px] overflow-y-auto">
          {filteredQueue.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(`/review/${item.conversationId}`)}
              className={`flex w-full flex-col gap-2 border-b border-stone-200 px-4 py-4 text-left transition hover:bg-stone-50 ${
                item.conversationId === selectedConversationId ? 'bg-stone-50' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-sm font-medium text-stone-900">{item.customerName}</p>
                <StatusBadge
                  label={`${Math.round(item.confidence * 100)}%`}
                  tone={item.confidenceBand === 'high' ? 'brand' : 'neutral'}
                />
              </div>
              <p className="text-sm text-stone-700">{item.detectedIntent}</p>
              <p className="line-clamp-2 text-xs leading-5 text-stone-500">{item.customerMessage}</p>
              <p className="text-xs text-stone-400">{item.submittedAt}</p>
            </button>
          ))}
        </div>
      </aside>

      <div className="border border-stone-200 bg-white">
        {reviewLoading || !review ? (
          <Skeleton className="h-[720px]" />
        ) : (
          <ReplyEditor
            review={review}
            draft={draft}
            isWorking={isWorking}
            statusMessage={statusMessage}
            onDraftChange={setDraft}
            onSave={handleSendEditedReply}
            onApprove={handleApprove}
            onRegenerate={handleRegenerate}
            onEscalate={handleEscalate}
          />
        )}
      </div>
    </div>
  );
}
