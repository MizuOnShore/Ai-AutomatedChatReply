import { useDeferredValue } from 'react';
import { Link } from 'react-router-dom';

import { useWorkspaceSearch } from '@/app/providers';
import { ChartSection } from '@/components/ChartSection';
import { InsightBlock } from '@/components/InsightBlock';
import { KPIInlineSummary } from '@/components/KPIInlineSummary';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useMockData } from '@/hooks/useMockData';
import { backendApi } from '@/lib/backend-api';

export function DashboardPage() {
  const { query } = useWorkspaceSearch();
  const deferredQuery = useDeferredValue(query);
  const { data, isLoading, error } = useMockData(() => backendApi.getDashboardData(), []);

  if (isLoading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-24" />
        <div className="grid gap-8 xl:grid-cols-[minmax(0,0.7fr)_minmax(300px,0.3fr)]">
          <Skeleton className="h-[380px]" />
          <Skeleton className="h-[320px]" />
        </div>
        <Skeleton className="h-[260px]" />
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Dashboard data is unavailable"
        description={error}
      />
    );
  }

  if (!data) {
    return null;
  }

  const recentConversations = data.recentConversations.filter((conversation) => {
    if (!deferredQuery.trim()) {
      return true;
    }

    const haystack = `${conversation.customerName} ${conversation.subject} ${conversation.detectedIntent}`.toLowerCase();
    return haystack.includes(deferredQuery.toLowerCase());
  });

  return (
    <div className="space-y-8">
      <KPIInlineSummary items={data.kpis} />

      <div className="grid gap-8 xl:grid-cols-[minmax(0,0.7fr)_minmax(300px,0.3fr)]">
        <ChartSection
          eyebrow="Response trend"
          title="Response handling stays anchored in the main operational flow"
          description="Average processing time is plotted directly in the dashboard workspace so operators can scan queue speed without switching context."
          data={data.responseTrend}
          primarySuffix="m"
          secondaryLabel="Decision volume"
        />

        <div className="space-y-6 pt-1">
          <InsightBlock
            eyebrow="Queue reading"
            headline={data.performanceInsight.headline}
            narrative={data.performanceInsight.narrative}
            recommendations={data.performanceInsight.recommendations}
          />

          <section className="border-t border-stone-200 pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Channel mix</p>
                <p className="mt-2 text-sm font-semibold text-stone-900">Auto-reply success by channel</p>
              </div>
              <StatusBadge label="Live API" tone="brand" />
            </div>
            <div className="mt-4 space-y-4">
              {data.performanceInsight.automationMix.map((item) => (
                <div key={item.channel}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-stone-600">{item.channel}</span>
                    <span className="font-medium text-stone-900">{item.value}%</span>
                  </div>
                  <div className="mt-2 h-1.5 bg-stone-100">
                    <div className="h-1.5 bg-[var(--brand)]" style={{ width: `${item.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <section className="border-t border-stone-200 pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Recent conversations</p>
            <h3 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-stone-950">Current queue snapshot</h3>
          </div>
          <Link to="/inbox" className="text-sm font-medium text-[var(--brand)]">
            Open inbox
          </Link>
        </div>

        {recentConversations.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              title="No conversations match the current search"
              description="Clear the topbar search or use a broader keyword."
            />
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto border border-stone-200 bg-white">
            <table className="min-w-full text-left">
              <thead>
                <tr className="border-b border-stone-200 text-[11px] uppercase tracking-[0.18em] text-stone-400">
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Inquiry</th>
                  <th className="px-5 py-3 font-medium">Intent</th>
                  <th className="px-5 py-3 font-medium">Decision</th>
                  <th className="px-5 py-3 font-medium">Updated</th>
                </tr>
              </thead>
              <tbody>
                {recentConversations.map((conversation) => (
                  <tr key={conversation.id} className="border-b border-stone-200 last:border-b-0">
                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-stone-900">{conversation.customerName}</p>
                      <p className="mt-1 text-xs text-stone-500">{conversation.channel}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm text-stone-800">{conversation.subject}</p>
                      <p className="mt-1 text-xs text-stone-500">{conversation.preview}</p>
                    </td>
                    <td className="px-5 py-4 text-sm text-stone-600">{conversation.detectedIntent}</td>
                    <td className="px-5 py-4">
                      <StatusBadge
                        label={conversation.latestDecision}
                        tone={conversation.status === 'pending-review' ? 'brand' : 'neutral'}
                      />
                    </td>
                    <td className="px-5 py-4 text-sm text-stone-500">{conversation.lastActivityAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
