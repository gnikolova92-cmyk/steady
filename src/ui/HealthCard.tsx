import { useState } from 'react';
import { Switch, Text, View } from 'react-native';

import { useHealthSync } from '@/state/useHealthSync';
import { Button, Card, H2, Muted, useStyles } from './components';
import { useColors } from './theme';

const NOT_HERE: Record<string, string> = {
  'not-iphone': 'Apple Health connects in the iPhone app.',
  'expo-go': 'Apple Health needs the full app build — it isn’t available in Expo Go.',
  unavailable: 'Apple Health isn’t available on this device.',
};

export function HealthCard() {
  const C = useColors();
  const s = useStyles();
  const { availability, enabled, lastSync, syncing, error, sync, connect, disconnect } = useHealthSync();
  const [result, setResult] = useState<string | null>(null);

  async function run(fn: () => Promise<{ weights: number; days: number } | null>) {
    setResult(null);
    const r = await fn();
    if (r) {
      setResult(
        r.weights || r.days
          ? `Imported ${r.weights} weigh-in${r.weights === 1 ? '' : 's'} and ${r.days} day${r.days === 1 ? '' : 's'} of steps & sleep.`
          : 'Nothing new found. If you expected data, check iPhone Settings → Health → Data Access & Devices → Steady.',
      );
    }
  }

  return (
    <Card style={{ gap: 10 }}>
      <H2>Apple Health</H2>
      <Muted>Bring in weigh-ins from your smart scale, plus steps and sleep. Steady only reads — it never changes your Health data.</Muted>

      {availability !== 'available' ? (
        <Muted style={{ fontSize: 13 }}>{NOT_HERE[availability]}</Muted>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Connect Apple Health</Text>
              <Muted style={{ fontSize: 13 }}>
                {enabled && lastSync
                  ? `Last synced ${new Date(lastSync).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`
                  : 'Weight, steps and sleep'}
              </Muted>
            </View>
            <Switch
              accessibilityLabel="Connect Apple Health"
              value={enabled}
              disabled={syncing}
              onValueChange={(v) => (v ? run(connect) : disconnect())}
              trackColor={{ true: C.brand, false: C.line }}
              thumbColor="#fff"
            />
          </View>
          {enabled && <Button label={syncing ? 'Syncing…' : 'Sync now'} variant="ghost" disabled={syncing} onPress={() => run(sync)} />}
          {result && <Text style={{ color: C.brand, fontSize: 14, fontWeight: '600' }}>{result}</Text>}
          {error && <Text style={{ color: C.warn, fontSize: 14 }}>{error}</Text>}
          <Muted style={{ fontSize: 12 }}>
            Weights you type into Steady always win — Health only fills days you didn’t log. To change access later: iPhone Settings → Health → Data Access & Devices.
          </Muted>
        </>
      )}
    </Card>
  );
}
