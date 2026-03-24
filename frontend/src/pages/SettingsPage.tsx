import { useEffect, useState } from 'react';

import { SettingsFormSection } from '@/components/SettingsFormSection';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useMockData } from '@/hooks/useMockData';
import { backendApi } from '@/lib/backend-api';
import type { AutomationSettings } from '@/types/domain';

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 rounded-full transition ${
        checked ? 'bg-[var(--brand)]' : 'bg-stone-300'
      }`}
    >
      <span
        className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
          checked ? 'left-6' : 'left-1'
        }`}
      />
    </button>
  );
}

export function SettingsPage() {
  const { data, isLoading, error } = useMockData(() => backendApi.getSettings(), []);
  const [draft, setDraft] = useState<AutomationSettings | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (data) {
      setDraft(data);
    }
  }, [data]);

  async function handleSave() {
    if (!draft) {
      return;
    }

    setIsSaving(true);
    const updated = await backendApi.updateSettings(draft);
    setDraft(updated);
    setStatusMessage('Automation settings saved.');
    setIsSaving(false);
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-[220px]" />
        <Skeleton className="h-[220px]" />
        <Skeleton className="h-[220px]" />
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Settings are unavailable"
        description={error}
      />
    );
  }

  if (!draft) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border border-stone-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Automation rules</p>
          <p className="mt-2 text-lg font-semibold text-stone-900">{draft.businessName}</p>
          <p className="mt-1 text-sm text-stone-500">Control the backend thresholds, hours, and escalation behavior.</p>
        </div>
        <div className="flex items-center gap-3">
          {statusMessage ? <span className="text-sm text-[var(--brand)]">{statusMessage}</span> : null}
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="rounded-md bg-[var(--brand)] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            {isSaving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.62fr)_minmax(320px,0.38fr)]">
        <div className="space-y-6">
          <SettingsFormSection
            title="Auto reply controls"
            description="These values write directly into the backend settings record."
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-stone-900">Enable auto replies</p>
                  <p className="mt-1 text-sm text-stone-500">Allow the engine to send low-risk replies without approval.</p>
                </div>
                <Toggle
                  checked={draft.autoReplyEnabled}
                  onChange={(value) => setDraft((current) => (current ? { ...current, autoReplyEnabled: value } : current))}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-stone-900">Confidence threshold</p>
                    <p className="mt-1 text-sm text-stone-500">Drafts below this score enter the review queue.</p>
                  </div>
                  <StatusBadge label={`${Math.round(draft.confidenceThreshold * 100)}%`} tone="brand" />
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="0.95"
                  step="0.01"
                  value={draft.confidenceThreshold}
                  onChange={(event) =>
                    setDraft((current) =>
                      current ? { ...current, confidenceThreshold: Number(event.target.value) } : current,
                    )
                  }
                  className="mt-4 w-full accent-[var(--brand)]"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium text-stone-700">AI provider</span>
                  <select
                    value={draft.aiProvider}
                    onChange={(event) =>
                      setDraft((current) =>
                        current ? { ...current, aiProvider: event.target.value } : current,
                      )
                    }
                    className="mt-2 w-full rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 outline-none transition focus:border-[var(--brand)]"
                  >
                    <option value="mock">Mock</option>
                    <option value="ollama">Ollama</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-stone-700">Timezone</span>
                  <input
                    value={draft.timezone}
                    onChange={(event) =>
                      setDraft((current) =>
                        current ? { ...current, timezone: event.target.value } : current,
                      )
                    }
                    className="mt-2 w-full rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 outline-none transition focus:border-[var(--brand)]"
                  />
                </label>
              </div>
            </div>
          </SettingsFormSection>

          <SettingsFormSection
            title="Business hours"
            description="The current backend supports one daily operating window."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-stone-700">Start time</span>
                <input
                  type="time"
                  value={draft.businessHoursStart}
                  onChange={(event) =>
                    setDraft((current) =>
                      current ? { ...current, businessHoursStart: event.target.value } : current,
                    )
                  }
                  className="mt-2 w-full rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 outline-none transition focus:border-[var(--brand)]"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-stone-700">End time</span>
                <input
                  type="time"
                  value={draft.businessHoursEnd}
                  onChange={(event) =>
                    setDraft((current) =>
                      current ? { ...current, businessHoursEnd: event.target.value } : current,
                    )
                  }
                  className="mt-2 w-full rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 outline-none transition focus:border-[var(--brand)]"
                />
              </label>
            </div>
          </SettingsFormSection>

          <SettingsFormSection
            title="Intent routing rules"
            description="These lists are persisted inside the backend `escalationRules` JSON."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-stone-700">Review intents</span>
                <input
                  value={draft.reviewIntents.join(', ')}
                  onChange={(event) =>
                    setDraft((current) =>
                      current
                        ? {
                            ...current,
                            reviewIntents: event.target.value
                              .split(',')
                              .map((value) => value.trim())
                              .filter(Boolean),
                          }
                        : current,
                    )
                  }
                  className="mt-2 w-full rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 outline-none transition focus:border-[var(--brand)]"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-stone-700">Escalate intents</span>
                <input
                  value={draft.escalateIntents.join(', ')}
                  onChange={(event) =>
                    setDraft((current) =>
                      current
                        ? {
                            ...current,
                            escalateIntents: event.target.value
                              .split(',')
                              .map((value) => value.trim())
                              .filter(Boolean),
                          }
                        : current,
                    )
                  }
                  className="mt-2 w-full rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 outline-none transition focus:border-[var(--brand)]"
                />
              </label>
            </div>
          </SettingsFormSection>
        </div>

        <div className="space-y-6">
          <SettingsFormSection
            title="Channels"
            description="These are pulled from the backend business snapshot."
          >
            <div className="space-y-3">
              {draft.channels.map((channel) => (
                <div
                  key={channel.id}
                  className="flex items-center justify-between border border-stone-200 bg-white px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-stone-900">{channel.label}</p>
                    <p className="mt-1 text-xs text-stone-500">Channel integration</p>
                  </div>
                  <StatusBadge label={channel.status} tone={channel.status === 'connected' ? 'brand' : 'neutral'} />
                </div>
              ))}
            </div>
          </SettingsFormSection>

          <SettingsFormSection
            title="Notifications"
            description="Notification preferences are stored in the backend escalation rules payload."
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-stone-900">Escalation alerts</p>
                  <p className="mt-1 text-sm text-stone-500">Notify the team when a thread is escalated.</p>
                </div>
                <Toggle
                  checked={draft.notifications.escalationAlerts}
                  onChange={(value) =>
                    setDraft((current) =>
                      current
                        ? {
                            ...current,
                            notifications: { ...current.notifications, escalationAlerts: value },
                          }
                        : current,
                    )
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-stone-900">Review digest</p>
                  <p className="mt-1 text-sm text-stone-500">Group review queue updates into a less noisy digest.</p>
                </div>
                <Toggle
                  checked={draft.notifications.reviewDigest}
                  onChange={(value) =>
                    setDraft((current) =>
                      current
                        ? {
                            ...current,
                            notifications: { ...current.notifications, reviewDigest: value },
                          }
                        : current,
                    )
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-stone-900">After-hours escalation</p>
                  <p className="mt-1 text-sm text-stone-500">Escalate high-risk intents more aggressively outside operating hours.</p>
                </div>
                <Toggle
                  checked={draft.notifications.afterHoursEscalation}
                  onChange={(value) =>
                    setDraft((current) =>
                      current
                        ? {
                            ...current,
                            notifications: { ...current.notifications, afterHoursEscalation: value },
                          }
                        : current,
                    )
                  }
                />
              </div>
            </div>
          </SettingsFormSection>
        </div>
      </div>
    </div>
  );
}
