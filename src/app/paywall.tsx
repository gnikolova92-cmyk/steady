import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStore } from '@/state/store';
import { Button, H1, Muted, s } from '@/ui/components';
import { C, PAD } from '@/ui/theme';

type Plan = 'annual' | 'monthly';

const PLANS: { id: Plan; title: string; price: string; sub: string; badge?: string }[] = [
  { id: 'annual', title: 'Annual', price: '$49.99 / year', sub: '7-day free trial · $4.17/mo', badge: 'SAVE 58%' },
  { id: 'monthly', title: 'Monthly', price: '$9.99 / month', sub: 'Cancel anytime' },
];

const BENEFITS = [
  'Early regain alerts before the scale gets away from you',
  'Weekly protein + strength plan to protect muscle',
  'Taper tracker and doctor report',
  'Food-noise insights and full history',
];

export default function Paywall() {
  const { setPremium } = useStore();
  const [plan, setPlan] = useState<Plan>('annual');

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  function purchase() {
    // TODO: RevenueCat — Purchases.purchasePackage(offering.annual | offering.monthly),
    // then set premium from the returned entitlement. Local flag only for now.
    setPremium(true);
    close();
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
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
        {PLANS.map((p) => {
          const on = plan === p.id;
          return (
            <Pressable
              key={p.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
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
                  <Text style={{ backgroundColor: C.gold, color: '#fff', fontWeight: '800', fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' }}>
                    {p.badge}
                  </Text>
                )}
                <Text style={s.label}>{p.price}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={{ padding: PAD, gap: 6 }}>
        <Button label={plan === 'annual' ? 'Start 7-day free trial' : 'Subscribe'} onPress={purchase} />
        <Muted style={{ fontSize: 12, textAlign: 'center' }}>
          {plan === 'annual' ? 'Free for 7 days, then $49.99/year. ' : ''}Cancel anytime in Settings. Restore purchases · Terms · Privacy
        </Muted>
      </View>
    </SafeAreaView>
  );
}
