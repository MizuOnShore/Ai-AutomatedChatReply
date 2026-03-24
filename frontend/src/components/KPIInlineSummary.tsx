import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { KPIStat } from '@/types/domain';

interface KPIInlineSummaryProps {
  items: KPIStat[];
}

export function KPIInlineSummary({ items }: KPIInlineSummaryProps) {
  return (
    <section className="border-y border-stone-200 bg-transparent">
      <div className="grid gap-x-6 gap-y-4 py-4 xl:grid-cols-5">
        {items.map((item) => {
          const TrendIcon =
            item.trend === 'up' ? ArrowUpRight : item.trend === 'down' ? ArrowDownRight : Minus;

          return (
            <div key={item.id} className="border-l border-stone-200 pl-4 first:border-l-0 first:pl-0">
              <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">{item.label}</p>
              <div className="mt-1.5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-xl font-semibold tracking-[-0.02em] text-stone-950">{item.value}</p>
                  <p className="mt-0.5 text-xs leading-5 text-stone-500">{item.detail}</p>
                </div>
                {item.delta ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500">
                    <TrendIcon className={cn('size-3.5', item.trend === 'up' && 'text-[var(--brand)]')} />
                    {item.delta}
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
