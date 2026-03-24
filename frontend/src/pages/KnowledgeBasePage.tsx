import { startTransition, useDeferredValue, useEffect, useMemo, useState } from 'react';

import { useWorkspaceSearch } from '@/app/providers';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useMockData } from '@/hooks/useMockData';
import { backendApi } from '@/lib/backend-api';
import type { KnowledgeBaseEntry, KnowledgeBaseStatus } from '@/types/domain';

export function KnowledgeBasePage() {
  const { query } = useWorkspaceSearch();
  const deferredQuery = useDeferredValue(query);
  const [activeCategory, setActiveCategory] = useState('all');
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [editorState, setEditorState] = useState<KnowledgeBaseEntry | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const { data, isLoading, error } = useMockData(
    () => backendApi.getKnowledgeBaseSnapshot(activeCategory),
    [activeCategory, refreshKey],
  );

  const filteredEntries = useMemo(() => {
    if (!data) {
      return [];
    }

    if (!deferredQuery.trim()) {
      return data.entries;
    }

    return data.entries.filter((entry) =>
      `${entry.question} ${entry.answer} ${entry.category} ${entry.tags.join(' ')}`
        .toLowerCase()
        .includes(deferredQuery.toLowerCase()),
    );
  }, [data, deferredQuery]);

  useEffect(() => {
    if (!filteredEntries.length) {
      setSelectedEntryId(null);
      setEditorState(null);
      return;
    }

    const nextEntry = filteredEntries.find((entry) => entry.id === selectedEntryId) ?? filteredEntries[0];
    setSelectedEntryId(nextEntry.id);
    setEditorState(nextEntry);
  }, [filteredEntries, selectedEntryId]);

  async function handleSave() {
    if (!editorState) {
      return;
    }

    await backendApi.updateKnowledgeBaseEntry(editorState.id, {
      question: editorState.question,
      answer: editorState.answer,
      category: editorState.category,
      status: editorState.status,
    });
    setStatusMessage('Knowledge base entry saved.');
    setRefreshKey((current) => current + 1);
  }

  async function handleCreate() {
    const nextCategory =
      activeCategory === 'all'
        ? data?.categories.find((category) => category.id !== 'all')?.id ?? 'greeting'
        : activeCategory;
    const created = await backendApi.createKnowledgeBaseEntry(nextCategory);
    setSelectedEntryId(created.id);
    setStatusMessage('New entry created.');
    setRefreshKey((current) => current + 1);
  }

  async function handleDeactivate() {
    if (!editorState) {
      return;
    }

    await backendApi.deactivateKnowledgeBaseEntry(editorState.id);
    setStatusMessage('Entry moved to inactive.');
    setRefreshKey((current) => current + 1);
  }

  if (isLoading) {
    return (
      <div className="grid gap-6 xl:grid-cols-[220px_minmax(0,0.9fr)_minmax(320px,0.62fr)]">
        <Skeleton className="h-[720px]" />
        <Skeleton className="h-[720px]" />
        <Skeleton className="h-[720px]" />
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Knowledge base data is unavailable"
        description={error}
      />
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-4">
      {statusMessage ? (
        <div className="border border-stone-200 bg-white px-4 py-3 text-sm text-[var(--brand)]">
          {statusMessage}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[220px_minmax(0,0.9fr)_minmax(320px,0.62fr)]">
        <aside className="border border-stone-200 bg-white px-4 py-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Categories</p>
          <div className="mt-4 space-y-1">
            {data.categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => {
                  startTransition(() => setActiveCategory(category.id));
                }}
                className={`flex w-full items-center justify-between px-3 py-2.5 text-sm transition ${
                  activeCategory === category.id
                    ? 'bg-stone-50 text-stone-900'
                    : 'text-stone-600 hover:bg-stone-50'
                }`}
              >
                <span>{category.label}</span>
                <span className="text-xs opacity-70">{category.count}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="border border-stone-200 bg-white">
          <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">FAQ list</p>
              <p className="mt-2 text-lg font-semibold text-stone-900">{filteredEntries.length} entries visible</p>
            </div>
            <button
              type="button"
              onClick={handleCreate}
              className="rounded-md bg-[var(--brand)] px-4 py-2.5 text-sm font-medium text-white"
            >
              Add entry
            </button>
          </div>

          {!filteredEntries.length ? (
            <div className="px-5 py-5">
              <EmptyState
                title="No entry matched this filter"
                description="Clear the search or switch categories to restore the current backend knowledge set."
                actionLabel="Add entry"
                onAction={handleCreate}
              />
            </div>
          ) : (
            <div className="max-h-[720px] overflow-y-auto">
              {filteredEntries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    setSelectedEntryId(entry.id);
                    setEditorState(entry);
                  }}
                  className={`flex w-full flex-col gap-2 border-b border-stone-200 px-5 py-4 text-left transition hover:bg-stone-50 ${
                    entry.id === selectedEntryId ? 'bg-stone-50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-stone-900">{entry.question}</p>
                    <StatusBadge
                      label={entry.status}
                      tone={entry.status === 'live' ? 'brand' : 'neutral'}
                    />
                  </div>
                  <p className="line-clamp-2 text-sm leading-6 text-stone-500">{entry.answer}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-stone-400">
                    <span>{entry.category}</span>
                    <span>{entry.updatedAt}</span>
                    <span>{entry.tags.join(', ')}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="border border-stone-200 bg-white">
          {editorState ? (
            <>
              <div className="border-b border-stone-200 px-5 py-4">
                <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Inline editor</p>
                <p className="mt-2 text-lg font-semibold text-stone-900">Refine the response before publishing</p>
              </div>

              <div className="space-y-5 px-5 py-5">
                <label className="block">
                  <span className="text-sm font-medium text-stone-700">Question</span>
                  <input
                    value={editorState.question}
                    onChange={(event) =>
                      setEditorState((current) =>
                        current ? { ...current, question: event.target.value } : current,
                      )
                    }
                    className="mt-2 w-full rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 outline-none transition focus:border-[var(--brand)]"
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-medium text-stone-700">Answer</span>
                  <textarea
                    value={editorState.answer}
                    onChange={(event) =>
                      setEditorState((current) =>
                        current ? { ...current, answer: event.target.value } : current,
                      )
                    }
                    className="mt-2 min-h-[240px] w-full rounded-md border border-stone-200 bg-white px-4 py-4 text-sm leading-7 text-stone-800 outline-none transition focus:border-[var(--brand)]"
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-medium text-stone-700">Category</span>
                    <select
                      value={editorState.category}
                      onChange={(event) =>
                        setEditorState((current) =>
                          current ? { ...current, category: event.target.value } : current,
                        )
                      }
                      className="mt-2 w-full rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 outline-none transition focus:border-[var(--brand)]"
                    >
                      {data.categories
                        .filter((category) => category.id !== 'all')
                        .map((category) => (
                          <option key={category.id} value={category.label}>
                            {category.label}
                          </option>
                        ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-sm font-medium text-stone-700">Status</span>
                    <select
                      value={editorState.status}
                      onChange={(event) =>
                        setEditorState((current) =>
                          current
                            ? { ...current, status: event.target.value as KnowledgeBaseStatus }
                            : current,
                        )
                      }
                      className="mt-2 w-full rounded-md border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 outline-none transition focus:border-[var(--brand)]"
                    >
                      <option value="live">Live</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleSave}
                    className="rounded-md bg-[var(--brand)] px-4 py-2.5 text-sm font-medium text-white"
                  >
                    Save entry
                  </button>
                  <button
                    type="button"
                    onClick={handleDeactivate}
                    className="rounded-md border border-stone-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-700"
                  >
                    Deactivate
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="px-5 py-5">
              <EmptyState
                title="Select an entry to edit"
                description="Choose a knowledge entry from the list to update its wording or publication state."
              />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
