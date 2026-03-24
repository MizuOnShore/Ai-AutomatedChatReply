import { ArrowRight } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center border border-dashed border-stone-300 bg-white px-6 text-center">
      <p className="text-base font-semibold text-stone-900">{title}</p>
      <p className="mt-2 max-w-sm text-sm leading-6 text-stone-500">{description}</p>
      {actionLabel ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-2 rounded-md bg-[var(--brand)] px-4 py-2 text-sm font-medium text-white"
        >
          {actionLabel}
          <ArrowRight className="size-4" />
        </button>
      ) : null}
    </div>
  );
}
