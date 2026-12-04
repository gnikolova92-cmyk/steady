import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PRIVACY_URL, TERMS_URL } from '@/config';
import { planOptions, type PlanId } from '@/lib/subscription.ts';
import { buy, loadPlans, purchaseMode, restore, type LoadedPlans } from '@/state/purchases';
import { useStore } from '@/state/store';
import { Button, H1, Muted, SheetHandle, useStyles } from '@/ui/components';
import { PAD, useColors } from '@/ui/theme';

const BENEFITS = [
  'Early regain alerts before the scale gets away from you',
  'Weekly protein + strength plan to protect muscle',
  'Taper tracker and doctor report',
  'Food-noise insights and full history',
];

export default function Paywall() {
  const C = useColors();
  const s = useStyles();
  const { setPremium } = useStore();
  const [plans, setPlans] = useState<LoadedPlans | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [plan, setPlan] = useState<PlanId>('annual');
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);

  useEffect(() => {
    let alive = true;
    loadPlans()
      .then((p) => alive && setPlans(p))
      .catch(() => alive && setLoadError(true));
    return () => {
      alive = false;
    };
  }, []);

  const options = plans ? planOptions(plans.packages) : [];
  const selected = options.find((o) => o.id === plan) ?? options[0];

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  async function purchase() {
    if (!plans || !selected) return;
    setBusy('buy');
    setMessage(null);
    const r = await buy(plans, selected.index);
    setBusy(null);
    if (r.status === 'purchased') {
      // Live mode: PurchasesSync also hears this from StoreKit; setting it here avoids a flicker.
      setPremium(true);
      close();
    } else if (r.status === 'pending') {
      setMessage({ text: 'Your purchase is waiting for approval (for example Ask to Buy). Steady+ unlocks as soon as it’s approved.', tone: 'info' });
    } else if (r.status === 'error') {
      setMessage({ text: r.message, tone: 'error' });
    }
  }

  async function restorePurchases() {
    setBusy('restore');
    setMessage(null);
    const r = await restore();
    setBusy(null);
    if ('error' in r) return setMessage({ text: r.error, tone: 'error' });
    if (r.active) {
      setPremium(true);
      close();
    } else {
      setMessage({ text: 'No active Steady+ subscription was found for this Apple ID.', tone: 'info' });
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <SheetHandle />
      <View style={{ alignItems: 'flex-end', paddingHorizontal: PAD }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={12}>
          <Text style={{ fontSize: 22, color: C.muted }}>✕</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: PAD, gap: 16 }}>
        <H1>You worked hard for this result. Keep it.</H1>
        <View style={{ gap: 10 }}>
          {BENEFITS.map((b) => (
            <View key={b} style={{ flexDirection: 'row', gap: 10 }}>
              <Text style={{ color: C.brand, fontSize: 17, fontWeight: '700' }}>✓</Text>
              <Text style={[s.label, { flex: 1, fontWeight: '500' }]}>{b}</Text>
            </View>
          ))}
        </View>

        {!plans && !loadError && <ActivityIndicator color={C.brand} style={{ marginVertical: 24 }} />}
        {(loadError || (plans && options.length === 0)) && (
          <Muted>Subscriptions couldn’t be loaded from the App Store. Check your connection and try again later.</Muted>
        )}

        {options.map((p) => {
          const on = selected?.id === p.id;
          return (
            <Pressable
              key={p.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              aria-checked={on}
              accessibilityLabel={`${p.title}, ${p.price}${p.sub ? `, ${p.sub}` : ''}`}
              onPress={() => setPlan(p.id)}
              style={{
                borderWidth: 2,
                borderColor: on ? C.brand : C.line,
                backgroundColor: C.card,
                borderRadius: 16,
                padding: 16,
                flexDirection: 'row',
                alignItems: 'center',
              }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.h2}>{p.title}</Text>
                <Muted>{p.sub}</Muted>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                {p.badge && (
                  <Text maxFontSizeMultiplier={1.4} style={{ backgroundColor: C.gold, color: C.onGold, fontWeight: '800', fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' }}>
                    {p.badge}
                  </Text>
                )}
                <Text style={s.label}>{p.price}</Text>
              </View>
            </Pressable>
          );
        })}

        {purchaseMode === 'preview' && (
          <Muted style={{ fontSize: 12 }}>Preview: no payment is taken here. In the App Store version this button opens Apple’s purchase sheet.</Muted>
        )}
      </ScrollView>

      <View style={{ padding: PAD, gap: 6 }}>
        {message && <Text style={{ color: message.tone === 'error' ? C.warn : C.brand, fontSize: 14, textAlign: 'center' }}>{message.text}</Text>}
        <Button label={busy === 'buy' ? 'Opening the App Store…' : (selected?.cta ?? 'Subscribe')} onPress={purchase} disabled={!selected || busy != null} />
        {selected && <Muted style={{ fontSize: 12, textAlign: 'center', lineHeight: 17 }}>{selected.legal}</Muted>}
        <Button label="Maybe later" variant="ghost" onPress={close} disabled={busy === 'buy'} />
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18, paddingTop: 2 }}>
          <LinkText label={busy === 'restore' ? 'Restoring…' : 'Restore purchases'} onPress={restorePurchases} disabled={busy != null} />
          <LinkText label="Terms" onPress={() => Linking.openURL(TERMS_URL)} />
          {PRIVACY_URL ? <LinkText label="Privacy" onPress={() => Linking.openURL(PRIVACY_URL as string)} /> : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

function LinkText({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const C = useColors();
  return (
    <Pressable accessibilityRole="link" onPress={onPress} disabled={disabled} hitSlop={8}>
      <Text style={{ color: C.muted, fontSize: 13, textDecorationLine: 'underline', opacity: disabled ? 0.5 : 1 }}>{label}</Text>
    </Pressable>
  );
}
