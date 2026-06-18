"use client";

import { useEffect, useRef } from "react";
import { POLL_INTERVAL_MS } from "@/lib/constants";

export function usePolling<T>(
  fetcher: () => Promise<T>,
  onData: (data: T) => void,
  enabled = true
) {
  const fetcherRef = useRef(fetcher);
  const onDataRef = useRef(onData);

  useEffect(() => {
    fetcherRef.current = fetcher;
    onDataRef.current = onData;
  });

  useEffect(() => {
    if (!enabled) return;

    let active = true;

    const poll = async () => {
      try {
        const data = await fetcherRef.current();
        if (active) onDataRef.current(data);
      } catch {
        // ignore transient errors
      }
    };

    poll();
    const id = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [enabled]);
}
