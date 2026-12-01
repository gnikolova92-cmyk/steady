import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { shouldAutoSync } from '@/lib/health.ts';
import { useStore } from './store';
import { useHealthSync } from './useHealthSync';

/** Syncs Apple Health when the app opens or comes back to the foreground (at most hourly). */
export function HealthAutoSync() {
  const { ready, healthSync } = useStore();
  const { availability, sync } = useHealthSync();
  const latest = useRef({ healthSync, sync });

  useEffect(() => {
    latest.current = { healthSync, sync };
  });

  useEffect(() => {
    if (!ready || availability !== 'available') return;
    const maybeSync = () => {
      if (shouldAutoSync(latest.current.healthSync, new Date())) latest.current.sync().catch(() => {});
    };
    maybeSync();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && maybeSync());
    return () => sub.remove();
  }, [ready, availability]);

  return null;
}
