import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { manageSubscription, purchaseMode, restore } from '@/state/purchases';
import { useStore } from '@/state/store';
import { Button, Card, H2, Muted } from './components';
import { useColors } from './theme';

export function SubscriptionCard() {
  const C = useColors();
  const { premium, setPremium } = useStore();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function restorePurchases() {
    setBusy(true);
    setMessage(null);
    const r = await restore();
    setBusy(false);
    if ('error' in r) return setMessage(r.error);
    setPremium(r.active);
    setMessage(r.active ? 'Steady+ restored.' : 'No active Steady+ subscription was found for this Apple ID.');
  }

  return (
    <Card style={{ gap: 8 }}>
      <H2>Subscription</H2>
      <Muted>{premium ? 'Steady+ is active.' : 'You’re on the free plan.'}</Muted>
      {!premium && <Button label="See Steady+" onPress={() => router.push('/paywall')} />}
      {purchaseMode === 'live' ? (
        <>
          {premium && <Button label="Manage or cancel subscription" variant="ghost" onPress={() => manageSubscription()} />}
          <Button label={busy ? 'Restoring…' : 'Restore purchases'} variant="ghost" onPress={restorePurchases} disabled={busy} />
        </>
      ) : (
        <>
          {premium && <Button label="Turn off Steady+ (preview only)" variant="ghost" onPress={() => setPremium(false)} />}
          <Muted style={{ fontSize: 12 }}>Preview mode: purchases are simulated. The App Store version uses real subscriptions.</Muted>
        </>
      )}
      {message && <Text style={{ color: C.brand, fontSize: 14, fontWeight: '600' }}>{message}</Text>}
    </Card>
  );
}
