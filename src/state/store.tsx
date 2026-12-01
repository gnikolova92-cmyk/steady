import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { today } from '@/lib/dates.ts';
import { convertUnits, latestWeight, type AppData } from '@/lib/backup.ts';
import { DEFAULT_HEALTH_SYNC, type HealthDay, type HealthSyncState } from '@/lib/health.ts';
import { DEFAULT_REMINDERS, type ReminderSettings } from '@/lib/reminders.ts';
import type { CheckIn, Profile, TaperStep, WeightUnit } from '@/lib/types.ts';
import type { WorkoutLogEntry } from '@/lib/workouts.ts';

const KEY = 'steady:v1';

interface Persisted {
  profile: Profile | null;
  checkIns: Record<string, CheckIn>;
  taper: TaperStep[];
  /**
   * Local premium flag. TODO: replace with RevenueCat entitlement check
   * (`Purchases.getCustomerInfo()`) once the store products exist.
   */
  premium: boolean;
  reminders: ReminderSettings;
  workoutLog: WorkoutLogEntry[];
  /** Steps and sleep per day from Apple Health */
  health: Record<string, HealthDay>;
  healthSync: HealthSyncState;
}

const EMPTY: Persisted = {
  profile: null,
  checkIns: {},
  taper: [],
  premium: false,
  reminders: DEFAULT_REMINDERS,
  workoutLog: [],
  health: {},
  healthSync: DEFAULT_HEALTH_SYNC,
};

interface Store extends Persisted {
  ready: boolean;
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
  setHealthSync: (patch: Partial<HealthSyncState>) => void;
  /** Applies a Health sync: fills weights on days without one, replaces steps/sleep, stamps the time. */
  applyHealthSync: (r: { weights: { date: string; weight: number }[]; health: Record<string, HealthDay>; at: string }) => void;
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

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as Partial<Persisted>;
        // Merge defaults so data saved by older versions gains new fields.
        setData({ ...EMPTY, ...saved, reminders: { ...DEFAULT_REMINDERS, ...saved.reminders }, healthSync: { ...DEFAULT_HEALTH_SYNC, ...saved.healthSync } });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  // Every update goes through here so state and storage never diverge.
  const update = useCallback((fn: (d: Persisted) => Persisted) => {
    setData((prev) => {
      const next = fn(prev);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const store = useMemo<Store>(() => {
    const date = today();
    const checkInList = Object.values(data.checkIns).sort((a, b) => a.date.localeCompare(b.date));
    const patchDay = (d: Persisted, day: string, patch: Partial<CheckIn>): Persisted => ({
      ...d,
      checkIns: { ...d.checkIns, [day]: { ...(d.checkIns[day] ?? emptyCheckIn(day)), ...patch } },
    });
    return {
      ...data,
      ready,
      paywallPending,
      clearPaywallPending: () => setPaywallPending(false),
      checkInList,
      todayCheckIn: data.checkIns[date] ?? emptyCheckIn(date),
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
      restore: (restored) => update((d) => ({ ...EMPTY, ...restored, premium: d.premium, healthSync: { ...d.healthSync, lastSync: null } })),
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
      setPremium: (premium) => update((d) => ({ ...d, premium })),
      setReminders: (patch) => update((d) => ({ ...d, reminders: { ...d.reminders, ...patch } })),
      logWorkout: (routineId) =>
        update((d) => ({ ...d, workoutLog: [...d.workoutLog, { id: `${Date.now()}`, date, routineId }] })),
      setHealthSync: (patch) => update((d) => ({ ...d, healthSync: { ...d.healthSync, ...patch } })),
      applyHealthSync: ({ weights, health, at }) =>
        update((d) => {
          let next: Persisted = { ...d, health, healthSync: { ...d.healthSync, lastSync: at } };
          for (const w of weights) {
            // Re-check against current data: never overwrite a weight typed in the meantime.
            if (next.checkIns[w.date]?.weight != null) continue;
            next = { ...next, checkIns: { ...next.checkIns, [w.date]: { ...(next.checkIns[w.date] ?? emptyCheckIn(w.date)), weight: w.weight } } };
          }
          return syncCurrentWeight(next);
        }),
      resetAll: () => update(() => EMPTY),
    };
  }, [data, ready, paywallPending, update]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
