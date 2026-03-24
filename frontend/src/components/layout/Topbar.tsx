import { Bell, Menu, Search } from 'lucide-react';

import { useWorkspaceSearch } from '@/app/providers';
import { initials } from '@/lib/utils';

interface TopbarProps {
  title: string;
  subtitle: string;
  userName: string;
  onOpenSidebar: () => void;
}

export function Topbar({ title, subtitle, userName, onOpenSidebar }: TopbarProps) {
  const { placeholder, query, setQuery } = useWorkspaceSearch();

  return (
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-[rgba(245,245,247,0.92)] backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          className="rounded-md border border-stone-200 bg-white p-2 text-stone-600 md:hidden"
          onClick={onOpenSidebar}
          aria-label="Open sidebar"
        >
          <Menu className="size-4" />
        </button>

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold tracking-[-0.02em] text-stone-950">{title}</h2>
          <p className="truncate text-xs text-stone-500">{subtitle}</p>
        </div>

        <div className="hidden min-w-[280px] max-w-md flex-1 lg:block">
          <label className="flex items-center gap-3 rounded-md border border-stone-200 bg-white px-3 py-2">
            <Search className="size-4 text-stone-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={placeholder}
              className="w-full border-0 bg-transparent text-sm text-stone-700 outline-none placeholder:text-stone-400"
            />
          </label>
        </div>

        <button
          type="button"
          className="hidden rounded-md border border-stone-200 bg-white p-2 text-stone-500 transition hover:text-stone-900 sm:inline-flex"
          aria-label="Notifications"
        >
          <Bell className="size-4" />
        </button>

        <div className="flex items-center gap-3 rounded-md border border-stone-200 bg-white px-3 py-2">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-stone-900">{userName}</p>
            <p className="text-xs text-stone-500">Workspace</p>
          </div>
          <div className="flex size-8 items-center justify-center rounded-md bg-stone-900 text-xs font-semibold text-white">
            {initials(userName)}
          </div>
        </div>
      </div>

      <div className="border-t border-stone-200 px-4 py-3 lg:hidden">
        <label className="flex items-center gap-3 rounded-md border border-stone-200 bg-white px-3 py-2">
          <Search className="size-4 text-stone-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={placeholder}
            className="w-full border-0 bg-transparent text-sm text-stone-700 outline-none placeholder:text-stone-400"
          />
        </label>
      </div>
    </header>
  );
}
