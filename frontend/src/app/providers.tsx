import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useState,
} from 'react';

import type { AppUser } from '@/types/domain';

export const AUTH_STORAGE_KEY = 'relaydesk-auth';

interface AuthContextValue {
  user: AppUser | null;
  isAuthenticated: boolean;
  login: (nextUser: AppUser) => void;
  logout: () => void;
}

interface SearchContextValue {
  query: string;
  placeholder: string;
  setQuery: (value: string) => void;
  setPlaceholder: (value: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const SearchContext = createContext<SearchContextValue | null>(null);

export function AppProviders({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [query, setQuery] = useState('');
  const [placeholder, setPlaceholder] = useState('Search');

  useEffect(() => {
    const stored = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!stored) {
      return;
    }

    try {
      setUser(JSON.parse(stored) as AppUser);
    } catch {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }, []);

  const authValue: AuthContextValue = {
    user,
    isAuthenticated: Boolean(user),
    login(nextUser) {
      setUser(nextUser);
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
    },
    logout() {
      setUser(null);
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    },
  };

  const searchValue: SearchContextValue = {
    query,
    placeholder,
    setQuery,
    setPlaceholder,
  };

  return (
    <AuthContext.Provider value={authValue}>
      <SearchContext.Provider value={searchValue}>{children}</SearchContext.Provider>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AppProviders.');
  }
  return context;
}

export function useWorkspaceSearch() {
  const context = useContext(SearchContext);
  if (!context) {
    throw new Error('useWorkspaceSearch must be used within AppProviders.');
  }
  return context;
}
