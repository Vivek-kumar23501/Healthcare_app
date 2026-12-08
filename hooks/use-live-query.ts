"use client";

import * as React from "react";

interface UseLiveQueryOptions {
  refreshInterval?: number;
  enabled?: boolean;
}

export function useLiveQuery<T>(
  fetcher: () => Promise<T>,
  options: UseLiveQueryOptions = {}
) {
  const { refreshInterval = 5000, enabled = true } = options;
  const [data, setData] = React.useState<T | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  const fetcherRef = React.useRef(fetcher);
  fetcherRef.current = fetcher;
  const hasLoadedOnceRef = React.useRef(false);

  const mutate = React.useCallback(async () => {
    if (!enabled) return;
    if (!hasLoadedOnceRef.current) {
      setLoading(true);
    } else {
      setIsRefreshing(true);
    }
    try {
      const result = await fetcherRef.current();
      setData(result);
      setError(null);
      hasLoadedOnceRef.current = true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh data");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [enabled]);

  React.useEffect(() => {
    if (!enabled) return;
    mutate();
  }, [enabled, mutate]);

  React.useEffect(() => {
    if (!enabled || refreshInterval <= 0) return;

    const tick = () => {
      if (document.visibilityState === "visible") {
        mutate();
      }
    };

    const interval = setInterval(tick, refreshInterval);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [enabled, refreshInterval, mutate]);

  return { data, loading, isRefreshing, error, mutate };
}
