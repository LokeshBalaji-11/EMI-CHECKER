'use client';

import { useEffect, useState } from 'react';
import { WifiOff, Clock } from 'lucide-react';
import { subscribeSlowNetwork } from '@/lib/api';

export default function NetworkStatusBanner() {
  const [isOffline, setIsOffline] = useState(false);
  const [isSlowRequest, setIsSlowRequest] = useState(false);
  const [isSlowConnection, setIsSlowConnection] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateOnline = () => setIsOffline(!navigator.onLine);
    updateOnline();
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);

    const conn = (navigator as Navigator & {
      connection?: { effectiveType?: string; addEventListener?: (t: string, cb: () => void) => void; removeEventListener?: (t: string, cb: () => void) => void };
    }).connection;

    const updateConn = () => {
      const et = conn?.effectiveType;
      setIsSlowConnection(et === 'slow-2g' || et === '2g');
    };
    updateConn();
    conn?.addEventListener?.('change', updateConn);

    const unsub = subscribeSlowNetwork(setIsSlowRequest);

    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
      conn?.removeEventListener?.('change', updateConn);
      unsub();
    };
  }, []);

  if (!isOffline && !isSlowRequest && !isSlowConnection) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`mb-4 flex items-start sm:items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
        isOffline
          ? 'border-rose-500/40 bg-rose-950/60 text-rose-100'
          : 'border-amber-500/40 bg-amber-950/50 text-amber-100'
      }`}
    >
      {isOffline ? (
        <WifiOff className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-rose-300" aria-hidden="true" />
      ) : (
        <Clock className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-amber-300" aria-hidden="true" />
      )}
      <p className="leading-snug">
        {isOffline
          ? 'You are offline. Local audit tools remain available, and network requests will resume once connected.'
          : isSlowRequest
            ? 'Taking longer than usual due to a slow network — still working on your request.'
            : 'Slow network connection detected (2G). Requests may take a few extra seconds.'}
      </p>
    </div>
  );
}
