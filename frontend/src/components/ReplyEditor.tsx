import { CircleAlert, PencilLine, RotateCcw, Send } from 'lucide-react';

import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatConfidence } from '@/lib/utils';
import type { ReviewSnapshot } from '@/types/domain';

interface ReplyEditorProps {
  review: ReviewSnapshot;
  draft: string;
  isWorking: boolean;
  statusMessage: string | null;
  onDraftChange: (value: string) => void;
  onSave: () => void;
  onApprove: () => void;
  onRegenerate: () => void;
  onEscalate: () => void;
}

export function ReplyEditor({
  review,
  draft,
  isWorking,
  statusMessage,
  onDraftChange,
  onSave,
  onApprove,
  onRegenerate,
  onEscalate,
}: ReplyEditorProps) {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)]">
      <section className="border-r border-stone-200 bg-white pr-6">
        <div className="border-b border-stone-200 px-5 py-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Customer context</p>
          <p className="mt-2 text-lg font-semibold text-stone-900">{review.customerName}</p>
          <p className="text-sm text-stone-500">
            {review.channel} / Submitted {review.submittedAt}
          </p>
        </div>

        <div className="space-y-5 px-5 py-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Latest message</p>
            <p className="mt-3 border border-stone-200 bg-stone-50 px-4 py-4 text-sm leading-6 text-stone-700">
              {review.customerMessage}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Detected intent</p>
              <p className="mt-2 text-sm font-medium text-stone-900">{review.detectedIntent}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Confidence</p>
              <div className="mt-2 flex items-center gap-2">
                <StatusBadge
                  label={formatConfidence(review.confidence)}
                  tone={review.confidenceBand === 'high' ? 'brand' : 'neutral'}
                />
                <span className="text-sm text-stone-500">{review.confidenceBand}</span>
              </div>
              <div className="mt-3 h-2 rounded-full bg-stone-100">
                <div className="h-2 rounded-full bg-[var(--brand)]" style={{ width: `${review.confidence * 100}%` }} />
              </div>
            </div>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Processing notes</p>
            <div className="mt-3 space-y-2">
              {review.contextNotes.map((note) => (
                <div key={note} className="border border-stone-200 bg-white px-4 py-3 text-sm text-stone-600">
                  {note}
                </div>
              ))}
            </div>
          </div>

          <div className="border border-stone-200 bg-stone-50 px-4 py-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-stone-500">Escalation rule</p>
            <p className="mt-2 text-sm leading-6 text-stone-700">{review.escalationHint}</p>
          </div>
        </div>
      </section>

      <section className="bg-white">
        <div className="border-b border-stone-200 px-5 py-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">AI draft reply</p>
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="text-base font-semibold text-stone-900">Review before sending</p>
            {statusMessage ? <span className="text-sm text-[var(--brand)]">{statusMessage}</span> : null}
          </div>
        </div>

        <div className="px-5 py-5">
          <textarea
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            className="min-h-[320px] w-full rounded-md border border-stone-200 bg-white px-4 py-4 text-sm leading-7 text-stone-700 outline-none transition focus:border-[var(--brand)]"
          />

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onApprove}
              disabled={isWorking}
              className="inline-flex items-center gap-2 rounded-md bg-[var(--brand)] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              <Send className="size-4" />
              Approve send
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={isWorking}
              className="inline-flex items-center gap-2 rounded-md border border-stone-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 disabled:opacity-60"
            >
              <PencilLine className="size-4" />
              Edit reply
            </button>
            <button
              type="button"
              onClick={onRegenerate}
              disabled={isWorking}
              className="inline-flex items-center gap-2 rounded-md border border-stone-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 disabled:opacity-60"
            >
              <RotateCcw className="size-4" />
              Regenerate
            </button>
            <button
              type="button"
              onClick={onEscalate}
              disabled={isWorking}
              className="inline-flex items-center gap-2 rounded-md border border-stone-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 disabled:opacity-60"
            >
              <CircleAlert className="size-4" />
              Escalate
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
