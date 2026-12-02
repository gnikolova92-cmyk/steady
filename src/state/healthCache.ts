import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { EMPTY_HEALTH_CACHE, parseHealthCache, type HealthCache } from '@/lib/health.ts';

/**
 * Apple Health data lives in Library/Caches, which iOS never includes in
 * iCloud or computer backups. Everything else the app saves (AsyncStorage)
 * stays in the normal, backed-up location.
 */
const FILE_NAME = 'steady-health.json';
const onDevice = Platform.OS === 'ios' || Platform.OS === 'android';

function file() {
  return new File(Paths.cache, FILE_NAME);
}

export async function loadHealthCache(): Promise<HealthCache> {
  if (!onDevice) return EMPTY_HEALTH_CACHE;
  try {
    const f = file();
    return f.exists ? parseHealthCache(await f.text()) : EMPTY_HEALTH_CACHE;
  } catch {
    return EMPTY_HEALTH_CACHE;
  }
}

export function saveHealthCache(cache: HealthCache): void {
  if (!onDevice) return;
  try {
    const f = file();
    f.create({ overwrite: true });
    f.write(JSON.stringify(cache));
  } catch {
    // A lost cache only means the next sync re-reads Apple Health.
  }
}

export function clearHealthCache(): void {
  if (!onDevice) return;
  try {
    const f = file();
    if (f.exists) f.delete();
  } catch {
    // ignore
  }
}
