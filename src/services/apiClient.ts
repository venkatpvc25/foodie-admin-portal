import type { AuthSession } from '../models/auth';
import { API_BASE_URL, configError } from './config';
import { clearStoredSession, getStoredSession, storeSession } from './tokenStorage';

type QueryValue = string | number | boolean | undefined | null;
type ApiPayload = Record<string, unknown>;

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly payload?: unknown,
  ) {
    super(message);
  }
}

function buildUrl(path: string, query?: Record<string, QueryValue>) {
  if (configError) {
    throw new ApiError(configError, 0);
  }

  const url = new URL(path, API_BASE_URL);
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  });
  return url.toString();
}

function unwrapPayload<T>(payload: unknown, status: number): T {
  if (payload && typeof payload === 'object' && 'success' in payload) {
    const envelope = payload as ApiPayload;
    if (envelope.success === false) {
      throw new ApiError(String(envelope.message ?? 'Request failed'), status, payload);
    }
    if ('data' in envelope) {
      return envelope.data as T;
    }
  }

  return payload as T;
}

function normalizeRefreshedSession(payload: unknown, currentSession: AuthSession): AuthSession {
  const data = unwrapPayload<ApiPayload>(payload, 200);
  return {
    ...currentSession,
    accessToken: String(data.accessToken ?? data.token ?? currentSession.accessToken),
    refreshToken: data.refreshToken ? String(data.refreshToken) : currentSession.refreshToken,
    role: (data.role as AuthSession['role']) ?? currentSession.role,
    name: data.name ? String(data.name) : currentSession.name,
    userId: data.userId || data.id ? String(data.userId ?? data.id) : currentSession.userId,
  };
}

async function refreshSession(currentSession: AuthSession): Promise<AuthSession | null> {
  if (!currentSession.refreshToken) return null;

  const response = await fetch(buildUrl('/auth/refresh'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: currentSession.refreshToken }),
  });

  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;

  if (!response.ok) return null;

  const nextSession = normalizeRefreshedSession(payload, currentSession);
  storeSession(nextSession);
  return nextSession;
}

async function sendRequest(path: string, init: RequestInit, query: Record<string, QueryValue> | undefined, accessToken?: string) {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');

  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  return fetch(buildUrl(path, query), {
    ...init,
    headers,
  });
}

async function request<T>(path: string, init: RequestInit = {}, query?: Record<string, QueryValue>, retried = false): Promise<T> {
  const session = getStoredSession();
  let response = await sendRequest(path, init, query, session?.accessToken);

  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;

  if (response.status === 401 && session?.refreshToken && !retried) {
    const nextSession = await refreshSession(session);
    if (nextSession?.accessToken) {
      response = await sendRequest(path, init, query, nextSession.accessToken);
      const retryText = await response.text();
      const retryPayload = retryText ? JSON.parse(retryText) : null;

      if (!response.ok) {
        if (response.status === 401) clearStoredSession();
        throw new ApiError(retryPayload?.message ?? 'Request failed', response.status, retryPayload);
      }

      return unwrapPayload<T>(retryPayload, response.status);
    }
  }

  if (!response.ok) {
    if (response.status === 401) clearStoredSession();
    throw new ApiError(payload?.message ?? 'Request failed', response.status, payload);
  }

  return unwrapPayload<T>(payload, response.status);
}

export const apiClient = {
  get: <T>(path: string, query?: Record<string, QueryValue>) => request<T>(path, { method: 'GET' }, query),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};
