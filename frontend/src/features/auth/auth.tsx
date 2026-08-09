import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1';
const STORAGE_KEY = 'todoapp.auth';

export interface User {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

interface Tokens {
  accessToken: string;
  refreshToken: string;
}

interface AuthResponse {
  user: User;
  tokens: Tokens;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { displayName: string; email: string; password: string }) => Promise<void>;
  logout: () => void;
  authenticatedFetch: typeof fetch;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [tokens, setTokens] = useState<Tokens | null>(loadTokens());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      if (!tokens) {
        setLoading(false);
        return;
      }

      try {
        const me = await fetchMe(tokens.accessToken);
        if (!cancelled) {
          setUser(me);
        }
      } catch {
        try {
          const nextTokens = await refreshTokens(tokens.refreshToken);
          if (cancelled) {
            return;
          }
          persistTokens(nextTokens);
          setTokens(nextTokens);
          const me = await fetchMe(nextTokens.accessToken);
          if (!cancelled) {
            setUser(me);
          }
        } catch {
          if (!cancelled) {
            clearSession();
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, [tokens]);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    loading,
    login: async (email, password) => {
      const response = await apiRequest<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setSession(response.user, response.tokens, setUser, setTokens);
    },
    register: async ({ displayName, email, password }) => {
      const response = await apiRequest<AuthResponse>('/auth/register', {
        method: 'POST',
        // NOTE: createDefaultWorkspace is intentionally omitted — the backend does
        // not implement workspace creation yet and rejects the flag with 501.
        // Re-add it once the workspace layer exists.
        body: JSON.stringify({
          displayName,
          email,
          password,
        }),
      });
      setSession(response.user, response.tokens, setUser, setTokens);
    },
    logout: () => {
      clearSession();
      setUser(null);
      setTokens(null);
    },
    authenticatedFetch: async (input, init) => {
      if (!tokens) {
        throw new Error('Not authenticated');
      }

      let activeTokens = tokens;
      let response = await fetch(withApiBase(input), withAuthorization(init, activeTokens.accessToken));
      if (response.status === 401) {
        activeTokens = await refreshTokens(activeTokens.refreshToken);
        persistTokens(activeTokens);
        setTokens(activeTokens);
        response = await fetch(withApiBase(input), withAuthorization(init, activeTokens.accessToken));
      }
      return response;
    },
  }), [loading, tokens, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

function setSession(
  nextUser: User,
  nextTokens: Tokens,
  setUser: (user: User | null) => void,
  setTokens: (tokens: Tokens | null) => void,
) {
  persistTokens(nextTokens);
  setUser(nextUser);
  setTokens(nextTokens);
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}

function persistTokens(tokens: Tokens) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
}

function loadTokens(): Tokens | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as Tokens;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

async function fetchMe(accessToken: string) {
  return apiRequest<User>('/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

async function refreshTokens(refreshToken: string) {
  return apiRequest<Tokens>('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    throw new Error(payload?.error?.message ?? 'Request failed');
  }

  return response.json() as Promise<T>;
}

function withApiBase(input: RequestInfo | URL) {
  if (typeof input !== 'string') {
    return input;
  }
  return input.startsWith('http') ? input : `${API_BASE_URL}${input}`;
}

function withAuthorization(init: RequestInit | undefined, accessToken: string): RequestInit {
  return {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      Authorization: `Bearer ${accessToken}`,
    },
  };
}
