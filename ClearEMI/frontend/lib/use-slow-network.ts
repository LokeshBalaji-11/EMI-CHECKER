'use client';

import { useEffect, useState } from 'react';

/**
 * Tracks whether an async operation has been running longer than `thresholdMs`
 * or if the browser reports a slow/offline connection.
 */
export function useSlowNetwork(isLoading: boolean, thresholdMs = 2500) {
  const [isSlow, setIsSlow] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncOnline = () => setIsOffline(!navigator.onLine);
    syncOnline();
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  useEffect(() => {
    if (!isLoading) {
      setIsSlow(false);
      return;
    }
    const timer = setTimeout(() => setIsSlow(true), thresholdMs);
    return () => clearTimeout(timer);
  }, [isLoading, thresholdMs]);

  return { isSlow, isOffline };
}
