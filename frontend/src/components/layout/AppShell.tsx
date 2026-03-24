import { useEffect, useState } from 'react';
import { Outlet, useMatches } from 'react-router-dom';

import { useAuth, useWorkspaceSearch } from '@/app/providers';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';

interface RouteHandle {
  title: string;
  subtitle: string;
  searchPlaceholder: string;
}

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const matches = useMatches();
  const { user } = useAuth();
  const { setPlaceholder, setQuery } = useWorkspaceSearch();
  const routeHandle = matches.at(-1)?.handle as RouteHandle | undefined;

  useEffect(() => {
    setPlaceholder(routeHandle?.searchPlaceholder ?? 'Search');
    setQuery('');
  }, [routeHandle?.searchPlaceholder, setPlaceholder, setQuery]);

  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-stone-900">
      <div className="flex min-h-screen">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar
            title={routeHandle?.title ?? 'Workspace'}
            subtitle={routeHandle?.subtitle ?? 'Operational system'}
            userName={user?.name ?? 'Operator'}
            onOpenSidebar={() => setSidebarOpen(true)}
          />

          <main className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
