import { useCallback, useState } from 'react';

import { today } from '@/lib/dates.ts';
import { mergeHealthDays, sleepByNight, syncWindowStart, weightPatches } from '@/lib/health.ts';
import { fetchHealth, healthAvailability, requestHealthAccess } from './healthkit';
import { useStore } from './store';

export interface SyncResult {
  weights: number;
  days: number;
}

/** Connect / sync with Apple Health. Used by Settings and the background sync on app open. */
export function useHealthSync() {
  const { profile, checkIns, health, healthSync, applyHealthSync, setHealthSync } = useStore();
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const availability = healthAvailability();

  const sync = useCallback(async (): Promise<SyncResult | null> => {
    if (!profile || availability !== 'available') return null;
    setSyncing(true);
    setError(null);
    try {
      const t = today();
      const data = await fetchHealth(syncWindowStart(t, !healthSync.lastSync));
      const weights = weightPatches(checkIns, data.weights, profile.unit, t);
      const sleep = sleepByNight(data.sleep);
      const merged = mergeHealthDays(health, data.steps, sleep);
      applyHealthSync({ weights, health: merged, at: new Date().toISOString() });
      return { weights: weights.length, days: new Set([...data.steps.map((s) => s.date), ...sleep.keys()]).size };
    } catch {
      setError('Couldn’t read from Apple Health. Please try again.');
      return null;
    } finally {
      setSyncing(false);
    }
  }, [profile, availability, checkIns, health, healthSync.lastSync, applyHealthSync]);

  const connect = useCallback(async () => {
    setError(null);
    try {
      await requestHealthAccess();
      setHealthSync({ enabled: true });
    } catch {
      setError('Apple Health couldn’t be opened.');
      return null;
    }
    return sync();
  }, [setHealthSync, sync]);

  const disconnect = useCallback(() => setHealthSync({ enabled: false }), [setHealthSync]);

  return { availability, enabled: healthSync.enabled, lastSync: healthSync.lastSync, syncing, error, sync, connect, disconnect };
}
