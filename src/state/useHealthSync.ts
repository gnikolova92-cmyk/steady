import { useCallback, useState } from 'react';

import { today } from '@/lib/dates.ts';
import { mergeSyncIntoCache, syncWindowStart, weightsByDay } from '@/lib/health.ts';
import { fetchHealth, healthAvailability, requestHealthAccess } from './healthkit';
import { useStore } from './store';

export interface SyncResult {
  weights: number;
  days: number;
}

/** Connect / sync with Apple Health. Used by Settings and the background sync on app open. */
export function useHealthSync() {
  const { profile, healthCache, healthSync, applyHealthSync, setHealthEnabled } = useStore();
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const availability = healthAvailability();

  const sync = useCallback(async (): Promise<SyncResult | null> => {
    if (!profile || availability !== 'available') return null;
    setSyncing(true);
    setError(null);
    try {
      const t = today();
      const data = await fetchHealth(syncWindowStart(t, !healthCache.lastSync));
      const next = mergeSyncIntoCache(healthCache, data, new Date().toISOString());
      applyHealthSync(next);
      const newDays = Object.keys(next.days).filter((d) => !(d in healthCache.days)).length;
      const newWeights = [...weightsByDay(data.weights).keys()].filter((d) => !(d in healthCache.weightsKg)).length;
      return { weights: newWeights, days: newDays };
    } catch {
      setError('Couldn’t read from Apple Health. Please try again.');
      return null;
    } finally {
      setSyncing(false);
    }
  }, [profile, availability, healthCache, applyHealthSync]);

  const connect = useCallback(async () => {
    setError(null);
    try {
      await requestHealthAccess();
      setHealthEnabled(true);
    } catch {
      setError('Apple Health couldn’t be opened.');
      return null;
    }
    return sync();
  }, [setHealthEnabled, sync]);

  const disconnect = useCallback(() => setHealthEnabled(false), [setHealthEnabled]);

  return { availability, enabled: healthSync.enabled, lastSync: healthSync.lastSync, syncing, error, sync, connect, disconnect };
}
