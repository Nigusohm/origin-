import { useEffect, useState } from 'react';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const CACHE_TTL_MS = 60_000;
const responseCache = new Map<string, CacheEntry<unknown>>();

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  return typeof configured === 'string' && configured.trim()
    ? configured.trim().replace(/\/+$/, '')
    : '';
}

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalized}`;
}

export function useApiData<T>(
  endpoint: string,
  fallback: T,
  transform?: (raw: unknown) => T
): { data: T; loading: boolean } {
  const url = apiUrl(endpoint);
  const cached = responseCache.get(url) as CacheEntry<T> | undefined;
  const hasFreshCache = Boolean(cached && Date.now() - cached.timestamp < CACHE_TTL_MS);

  const [data, setData] = useState<T>(hasFreshCache && cached ? cached.data : fallback);
  const [loading, setLoading] = useState<boolean>(!hasFreshCache);

  useEffect(() => {
    if (hasFreshCache) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    async function load() {
      try {
        const res = await fetch(url, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const raw: unknown = await res.json();
        const next = transform ? transform(raw) : (raw as T);
        if (active) {
          responseCache.set(url, { data: next, timestamp: Date.now() });
          setData(next);
        }
      } catch (err) {
        if (active && !(err instanceof DOMException && err.name === 'AbortError')) {
          setData(fallback);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [url, hasFreshCache]);

  return { data, loading };
}
