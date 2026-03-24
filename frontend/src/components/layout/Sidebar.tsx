import {
  BarChart3,
  BookOpenText,
  BotMessageSquare,
  Inbox,
  LayoutGrid,
  LogOut,
  Settings2,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';

import { useAuth } from '@/app/providers';
import { cn, initials } from '@/lib/utils';
import type { NavigationKey } from '@/types/domain';

const navigationItems: Array<{
  label: string;
  href: string;
  icon: typeof LayoutGrid;
  key: NavigationKey;
}> = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutGrid, key: 'dashboard' },
  { label: 'Inbox', href: '/inbox', icon: Inbox, key: 'inbox' },
  { label: 'Reply review', href: '/review', icon: BotMessageSquare, key: 'review' },
  { label: 'Analytics', href: '/analytics', icon: BarChart3, key: 'analytics' },
  { label: 'Knowledge base', href: '/knowledge-base', icon: BookOpenText, key: 'knowledge-base' },
  { label: 'Settings', href: '/settings', icon: Settings2, key: 'settings' },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user, logout } = useAuth();

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-30 bg-stone-950/16 transition md:hidden',
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
      />
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-stone-200 bg-[var(--sidebar-bg)] px-3 py-3 transition md:static md:z-0 md:w-60 md:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between pb-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-stone-400">RelayDesk</p>
            <h1 className="mt-1 text-[15px] font-semibold text-stone-900">AI inquiry ops</h1>
          </div>
          <button
            type="button"
            className="rounded-md border border-stone-200 p-2 text-stone-500 md:hidden"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="border-y border-stone-200 py-3">
          <p className="text-sm font-medium text-stone-900">{user?.businessName}</p>
          <p className="mt-1 text-xs text-stone-500">Connected support workspace</p>
        </div>

        <nav className="mt-5 flex-1 space-y-0.5">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.key}
                to={item.href}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center justify-between px-3 py-2 text-sm transition',
                    isActive ? 'text-stone-900' : 'text-stone-500 hover:text-stone-900',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full',
                        isActive ? 'bg-[var(--brand)]' : 'bg-transparent',
                      )}
                    />
                    <span className="flex items-center gap-3">
                      <Icon className={cn('size-4', isActive ? 'text-[var(--brand)]' : 'text-stone-400')} />
                      {item.label}
                    </span>
                    <span className={cn('text-[10px] uppercase tracking-[0.16em]', isActive ? 'text-[var(--brand)]' : 'text-transparent')}>
                      live
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-stone-200 pt-3">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-md bg-stone-900 text-xs font-semibold text-white">
              {initials(user?.name ?? 'MR')}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-stone-900">{user?.name}</p>
              <p className="truncate text-xs text-stone-500">{user?.role}</p>
            </div>
          </div>
          <button
            type="button"
            className="mt-3 flex w-full items-center justify-between rounded-md border border-stone-200 bg-white px-3 py-2 text-sm text-stone-600 transition hover:text-stone-900"
            onClick={logout}
          >
            Sign out
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>
    </>
  );
}
