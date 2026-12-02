import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { today } from '@/lib/dates.ts';
import { convertUnits, latestWeight, type AppData } from '@/lib/backup.ts';
import { EMPTY_HEALTH_CACHE, withHealthWeights, type HealthCache, type HealthDay, type HealthSyncState } from '@/lib/health.ts';
import { DEFAULT_REMINDERS, type ReminderSettings } from '@/lib/reminders.ts';
import type { CheckIn, Profile, TaperStep, WeightUnit } from '@/lib/types.ts';
import type { WorkoutLogEntry } from '@/lib/workouts.ts';
import { clearHealthCache, loadHealthCache, saveHealthCache } from './healthCache';

const KEY = 'steady:v1';

interface Persisted {
  profile: Profile | null;
  checkIns: Record<string, CheckIn>;
  taper: TaperStep[];
  /**
   * Last known Steady+ status. In the iPhone app PurchasesSync keeps it in line
   * with StoreKit; it only matters for starting offline.
   */
  premium: boolean;
  reminders: ReminderSettings;
  workoutLog: WorkoutLogEntry[];
  /** Only the on/off setting. Health data itself is in the Caches-folder file, never here (see healthCache.ts). */
  healthSync: { enabled: boolean };
  /** weekStart of the recap the user closed on Today */
  recapDismissed: string | null;
}

const EMPTY: Persisted = {
  profile: null,
  checkIns: {},
  taper: [],
  premium: false,
  reminders: DEFAULT_REMINDERS,
  workoutLog: [],
  healthSync: { enabled: false },
  recapDismissed: null,
};

interface Store extends Omit<Persisted, 'healthSync'> {
  ready: boolean;
  /** Steps and sleep per day from Apple Health (from the cache, never saved with the rest) */
  health: Record<string, HealthDay>;
  healthCache: HealthCache;
  healthSync: HealthSyncState;
  /** What a backup may contain: only the user's own entries, nothing derived from Apple Health. */
  backupData: () => AppData;
  /** Set at the end of onboarding; the Today screen opens the paywall once it mounts. */
  paywallPending: boolean;
  clearPaywallPending: () => void;
  checkInList: CheckIn[];
  todayCheckIn: CheckIn;
  setProfile: (p: Profile, openPaywall?: boolean) => void;
  updateProfile: (p: Partial<Profile>) => void;
  updateCheckIn: (date: string, patch: Partial<CheckIn>) => void;
  deleteCheckIn: (date: string) => void;
  setUnit: (unit: WeightUnit) => void;
  /** Replaces all data with a restored backup; keeps the current subscription state. */
  restore: (data: AppData) => void;
  addProtein: (grams: number) => void;
  addTaperStep: (s: Omit<TaperStep, 'id'>) => void;
  removeTaperStep: (id: string) => void;
  setPremium: (v: boolean) => void;
  setReminders: (patch: Partial<ReminderSettings>) => void;
  logWorkout: (routineId: string) => void;
  setHealthEnabled: (enabled: boolean) => void;
  dismissRecap: (weekStart: string) => void;
  /** Stores the result of a Health sync in the cache file. */
  applyHealthSync: (cache: HealthCache) => void;
  resetAll: () => void;
}

const Ctx = createContext<Store | null>(null);

/** profile.currentWeight always mirrors the most recent logged weight (after edits and deletes too). */
function syncCurrentWeight(d: Persisted): Persisted {
  const w = latestWeight(d.checkIns);
  if (!d.profile || w == null || w === d.profile.currentWeight) return d;
  return { ...d, profile: { ...d.profile, currentWeight: w } };
}

export function emptyCheckIn(date: string): CheckIn {
  return { date, weight: null, appetite: null, foodNoise: null, mood: null, protein: 0 };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Persisted>(EMPTY);
  const [ready, setReady] = useState(false);
  const [paywallPending, setPaywallPending] = useState(false);
  const [healthCache, setHealthCache] = useState<HealthCache>(EMPTY_HEALTH_CACHE);

  useEffect(() => {
    const own = AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as Partial<Persisted> & { health?: unknown };
        // Older builds kept Health steps/sleep here; drop them so they leave the backed-up store.
        delete saved.health;
        // Merge defaults so data saved by older versions gains new fields.
        setData({ ...EMPTY, ...saved, reminders: { ...DEFAULT_REMINDERS, ...saved.reminders }, healthSync: { enabled: !!saved.healthSync?.enabled } });
      })
      .catch(async () => {
        // Saved data couldn't be read. Keep a copy before the app writes anything new over it,
        // so it can be recovered instead of being lost silently.
        try {
          const raw = await AsyncStorage.getItem(KEY);
          if (raw) await AsyncStorage.setItem(`${KEY}:unreadable:${Date.now()}`, raw);
        } catch {
          // nothing more we can do
        }
      });
    const cached = loadHealthCache().then(setHealthCache);
    Promise.all([own, cached]).finally(() => setReady(true));
  }, []);

  // Every update goes through here so state and storage never diverge.
  const update = useCallback((fn: (d: Persisted) => Persisted) => {
    setData((prev) => {
      const next = fn(prev);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  // Stable, so the App Store listeners aren't re-registered on every data change.
  const setPremium = useCallback((premium: boolean) => update((d) => (d.premium === premium ? d : { ...d, premium })), [update]);

  const store = useMemo<Store>(() => {
    const date = today();
    // What screens see: own entries + Apple Health weights on days without a typed weight.
    const shown = data.profile ? withHealthWeights(data.checkIns, healthCache.weightsKg, data.profile.unit, date) : data.checkIns;
    const checkInList = Object.values(shown).sort((a, b) => a.date.localeCompare(b.date));
    const shownWeight = latestWeight(shown);
    const profile = data.profile && shownWeight != null ? { ...data.profile, currentWeight: shownWeight } : data.profile;
    const patchDay = (d: Persisted, day: string, patch: Partial<CheckIn>): Persisted => ({
      ...d,
      checkIns: { ...d.checkIns, [day]: { ...(d.checkIns[day] ?? emptyCheckIn(day)), ...patch } },
    });
    return {
      ...data,
      profile,
      checkIns: shown,
      health: healthCache.days,
      healthCache,
      healthSync: { enabled: data.healthSync.enabled, lastSync: healthCache.lastSync },
      backupData: () => ({ profile: data.profile, checkIns: data.checkIns, taper: data.taper, reminders: data.reminders, workoutLog: data.workoutLog }),
      ready,
      paywallPending,
      clearPaywallPending: () => setPaywallPending(false),
      checkInList,
      todayCheckIn: shown[date] ?? emptyCheckIn(date),
      setProfile: (profile, openPaywall = false) => {
        setPaywallPending(openPaywall);
        update((d) => ({ ...d, profile }));
      },
      updateProfile: (p) => update((d) => (d.profile ? { ...d, profile: { ...d.profile, ...p } } : d)),
      updateCheckIn: (day, patch) => update((d) => syncCurrentWeight(patchDay(d, day, patch))),
      deleteCheckIn: (day) =>
        update((d) => {
          const checkIns = { ...d.checkIns };
          delete checkIns[day];
          return syncCurrentWeight({ ...d, checkIns });
        }),
      setUnit: (unit) =>
        update((d) => {
          if (!d.profile) return d;
          const converted = convertUnits(d.profile, d.checkIns, unit);
          return { ...d, profile: converted.profile, checkIns: converted.checkIns };
        }),
      // Health data isn't in backups; it re-syncs from Apple Health. Keep the connection setting.
      restore: (restored) => update((d) => ({ ...EMPTY, ...restored, premium: d.premium, healthSync: d.healthSync })),
      addProtein: (g) =>
        update((d) => {
          const cur = d.checkIns[date]?.protein ?? 0;
          return patchDay(d, date, { protein: Math.max(0, cur + g) });
        }),
      addTaperStep: (s) =>
        update((d) => ({
          ...d,
          taper: [...d.taper, { ...s, id: `${Date.now()}` }].sort((a, b) => a.date.localeCompare(b.date)),
        })),
      removeTaperStep: (id) => update((d) => ({ ...d, taper: d.taper.filter((t) => t.id !== id) })),
      setPremium,
      setReminders: (patch) => update((d) => ({ ...d, reminders: { ...d.reminders, ...patch } })),
      logWorkout: (routineId) =>
        update((d) => ({ ...d, workoutLog: [...d.workoutLog, { id: `${Date.now()}`, date, routineId }] })),
      dismissRecap: (weekStart) => update((d) => ({ ...d, recapDismissed: weekStart })),
      setHealthEnabled: (enabled) => {
        update((d) => ({ ...d, healthSync: { enabled } }));
        if (!enabled) {
          // Disconnecting removes what was read from Apple Health.
          clearHealthCache();
          setHealthCache(EMPTY_HEALTH_CACHE);
        }
      },
      applyHealthSync: (cache) => {
        saveHealthCache(cache);
        setHealthCache(cache);
      },
      resetAll: () => {
        clearHealthCache();
        setHealthCache(EMPTY_HEALTH_CACHE);
        update(() => EMPTY);
      },
    };
  }, [data, ready, paywallPending, healthCache, update, setPremium]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
