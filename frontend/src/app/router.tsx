import { Navigate, Outlet, RouterProvider, createBrowserRouter } from 'react-router-dom';

import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/app/providers';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { InboxPage } from '@/pages/InboxPage';
import { KnowledgeBasePage } from '@/pages/KnowledgeBasePage';
import { LoginPage } from '@/pages/LoginPage';
import { ReviewPage } from '@/pages/ReviewPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { WebsiteChatPage } from '@/pages/WebsiteChatPage';

interface RouteHandle {
  title: string;
  subtitle: string;
  searchPlaceholder: string;
}

function AuthBoundary() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
}

function LoginBoundary() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />;
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <AuthBoundary />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          {
            path: 'dashboard',
            element: <DashboardPage />,
            handle: {
              title: 'Dashboard',
              subtitle: 'Operational overview',
              searchPlaceholder: 'Search recent conversations',
            } satisfies RouteHandle,
          },
          {
            path: 'inbox',
            element: <InboxPage />,
            handle: {
              title: 'Inbox',
              subtitle: 'Customer conversations workspace',
              searchPlaceholder: 'Search by customer, intent, or channel',
            } satisfies RouteHandle,
          },
          {
            path: 'inbox/:conversationId',
            element: <InboxPage />,
            handle: {
              title: 'Inbox',
              subtitle: 'Customer conversations workspace',
              searchPlaceholder: 'Search by customer, intent, or channel',
            } satisfies RouteHandle,
          },
          {
            path: 'review',
            element: <ReviewPage />,
            handle: {
              title: 'Reply review',
              subtitle: 'Approve or escalate AI drafts',
              searchPlaceholder: 'Search pending review items',
            } satisfies RouteHandle,
          },
          {
            path: 'review/:conversationId',
            element: <ReviewPage />,
            handle: {
              title: 'Reply review',
              subtitle: 'Approve or escalate AI drafts',
              searchPlaceholder: 'Search pending review items',
            } satisfies RouteHandle,
          },
          {
            path: 'analytics',
            element: <AnalyticsPage />,
            handle: {
              title: 'Analytics',
              subtitle: 'Automation performance and traffic',
              searchPlaceholder: 'Search categories or channel metrics',
            } satisfies RouteHandle,
          },
          {
            path: 'knowledge-base',
            element: <KnowledgeBasePage />,
            handle: {
              title: 'Knowledge base',
              subtitle: 'Reusable answers and policy guidance',
              searchPlaceholder: 'Search questions, answers, or tags',
            } satisfies RouteHandle,
          },
          {
            path: 'settings',
            element: <SettingsPage />,
            handle: {
              title: 'Settings',
              subtitle: 'Automation rules and channel preferences',
              searchPlaceholder: 'Search settings',
            } satisfies RouteHandle,
          },
        ],
      },
    ],
  },
  {
    path: '/login',
    element: <LoginBoundary />,
  },
  {
    path: '/website-chat',
    element: <WebsiteChatPage />,
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
