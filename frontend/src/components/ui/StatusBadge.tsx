import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  label: string;
  tone?: 'neutral' | 'brand' | 'success' | 'warning' | 'danger';
}

const toneClasses = {
  neutral: 'border border-stone-200 bg-transparent text-stone-600',
  brand: 'border border-[var(--brand)]/30 bg-[var(--brand-soft)] text-[var(--brand)]',
  success: 'border border-stone-300 bg-stone-50 text-stone-700',
  warning: 'border border-stone-300 bg-stone-50 text-stone-700',
  danger: 'border border-stone-300 bg-stone-50 text-stone-800',
};

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  return (
    <span className={cn('inline-flex rounded-md px-2 py-0.5 text-[11px] font-medium', toneClasses[tone])}>
      {label}
    </span>
  );
}
