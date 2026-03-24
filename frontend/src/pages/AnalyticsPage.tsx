import { useDeferredValue } from 'react';

import { useWorkspaceSearch } from '@/app/providers';
import { ChartSection } from '@/components/ChartSection';
import { InsightBlock } from '@/components/InsightBlock';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useMockData } from '@/hooks/useMockData';
import { backendApi } from '@/lib/backend-api';

export function AnalyticsPage() {
  const { query } = useWorkspaceSearch();
  const deferredQuery = useDeferredValue(query);
  const { data, isLoading, error } = useMockData(() => backendApi.getAnalyticsSummary(), []);

  if (isLoading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-[380px]" />
        <Skeleton className="h-[300px]" />
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Analytics data is unavailable"
        description={error}
      />
    );
  }

  if (!data) {
    return null;
  }

  const filteredCategories = data.topCategories.filter((item) => {
    if (!deferredQuery.trim()) {
      return true;
    }
    return item.category.toLowerCase().includes(deferredQuery.toLowerCase());
  });

  return (
    <div className="space-y-8">
      <div className="grid gap-8 xl:grid-cols-[minmax(0,0.68fr)_minmax(300px,0.32fr)]">
        <ChartSection
          eyebrow="Processing trend"
          title={`${data.headlineMetric} ${data.headlineLabel}`}
          description="Average decision speed remains the primary analytical anchor. Decision volume is overlaid to show when slower handling lines up with heavier queue pressure."
          data={data.trendPoints}
          primarySuffix="m"
          secondaryLabel="Decision volume"
        />

        <section className="space-y-4 border-l border-stone-200 pl-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Throughput</p>
          {data.throughputMetrics.map((metric) => (
            <div key={metric.id} className="border-b border-stone-200 pb-4 last:border-b-0 last:pb-0">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-sm text-stone-500">{metric.label}</p>
                  <p className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-stone-950">{metric.value}</p>
                </div>
              </div>
              <p className="mt-2 text-sm text-stone-500">{metric.detail}</p>
            </div>
          ))}

          <div className="border-t border-stone-200 pt-5">
            <p className="text-sm font-semibold text-stone-900">Auto-reply success by channel</p>
            <div className="mt-4 space-y-4">
              {data.successRate.map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-stone-600">{item.label}</span>
                    <span className="font-medium text-stone-900">{item.value}%</span>
                  </div>
                  <div className="mt-2 h-1.5 bg-stone-100">
                    <div className="h-1.5 bg-[var(--brand)]" style={{ width: `${item.value}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-stone-400">{item.total} conversations recorded</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,0.5fr)_minmax(0,0.5fr)]">
        <InsightBlock
          eyebrow="Narrative"
          headline="What the live backend traffic suggests"
          narrative={data.insightNarrative[0] ?? 'No narrative available.'}
          recommendations={data.insightNarrative.slice(1)}
        />

        <section className="border border-stone-200 bg-white">
          <div className="border-b border-stone-200 px-5 py-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Inquiry categories</p>
            <h3 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-stone-950">Highest-volume topics</h3>
          </div>

          {filteredCategories.length === 0 ? (
            <div className="px-5 py-5">
              <EmptyState
                title="No category matched the search"
                description="Try a broader category name or clear the topbar search."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] uppercase tracking-[0.18em] text-stone-400">
                    <th className="px-5 py-3 font-medium">Category</th>
                    <th className="px-5 py-3 font-medium">Share</th>
                    <th className="px-5 py-3 font-medium">Volume</th>
                    <th className="px-5 py-3 font-medium">Handling</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCategories.map((item) => (
                    <tr key={item.category} className="border-b border-stone-200 last:border-b-0">
                      <td className="px-5 py-4 text-sm font-medium text-stone-900">{item.category}</td>
                      <td className="px-5 py-4 text-sm text-stone-600">{item.share}</td>
                      <td className="px-5 py-4 text-sm text-stone-600">{item.volume}</td>
                      <td className="px-5 py-4 text-sm text-stone-600">{item.handling}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
