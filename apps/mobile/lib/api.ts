import Constants from 'expo-constants';

import { supabase } from './supabase';

// Base URL for the web app's /api/* routes. Defaults to local dev; override in prod
// via app.json `extra.apiBaseUrl` or EXPO_PUBLIC_API_BASE_URL.
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ??
  (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ??
  'https://myrace.fyi';

export interface ApiFetchOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  /** Skip attaching the Supabase access token. */
  unauth?: boolean;
}

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly payload: unknown, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiFetch<T = unknown>(path: string, opts: ApiFetchOptions = {}): Promise<T> {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;

  const headers = new Headers(opts.headers);
  if (!headers.has('Content-Type') && opts.body !== undefined && !(opts.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('Accept', 'application/json');

  if (!opts.unauth) {
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token) {
      headers.set('Authorization', `Bearer ${data.session.access_token}`);
    }
  }

  const body =
    opts.body === undefined
      ? undefined
      : opts.body instanceof FormData
      ? opts.body
      : JSON.stringify(opts.body);

  let res = await fetch(url, { ...opts, headers, body });

  // Refresh-once on 401 in case the access token expired mid-flight.
  if (res.status === 401 && !opts.unauth) {
    const refreshed = await supabase.auth.refreshSession();
    if (refreshed.data.session?.access_token) {
      headers.set('Authorization', `Bearer ${refreshed.data.session.access_token}`);
      res = await fetch(url, { ...opts, headers, body });
    }
  }

  const text = await res.text();
  const payload = text ? safeJson(text) : null;

  if (!res.ok) {
    const errMsg =
      payload && typeof payload === 'object' && 'error' in payload
        ? String((payload as { error: unknown }).error)
        : null;
    const message = errMsg ?? `Request failed: ${res.status}`;
    throw new ApiError(res.status, payload, message);
  }

  return payload as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
