'use client';

import { useCallback, useEffect, useState } from 'react';

export async function api<T = unknown>(url: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !url.startsWith('/api/auth/')) window.location.assign('/login');
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

/** Fetches `url` now and every `everyMs`. */
export function usePolled<T>(url: string, everyMs = 10_000) {
  const [state, setState] = useState<{ url: string; data: T | null }>({ url, data: null });
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      const data = await api<T>(url);
      setState({ url, data });
      setError('');
    } catch (err) {
      setError((err as Error).message);
    }
  }, [url]);

  useEffect(() => {
    reload();
    const timer = setInterval(reload, everyMs);
    return () => clearInterval(timer);
  }, [reload, everyMs]);

  // Never show rows that belong to a previous filter.
  return { data: state.url === url ? state.data : null, error, reload };
}
