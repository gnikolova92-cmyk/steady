import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addDays, parseISODate, today } from '@/lib/dates.ts';
import { isLogged, proteinNoiseInsight, sevenDayAverage } from '@/lib/insights.ts';
import { useStore } from '@/state/store';
import { Card, Chip, H1, H2, Locked, Muted, s } from '@/ui/components';
import { KeepZoneChart } from '@/ui/KeepZoneChart';
import { C, PAD } from '@/ui/theme';

const FREE_DAYS = 7;

export default function Progress() {
  const { profile, checkInList, premium } = useStore();
  const [range, setRange] = useState<7 | 30 | 90>(7);
  if (!profile) return null;

  const date = today();
  const days = premium ? range : FREE_DAYS;
  const avg = sevenDayAverage(checkInList, date);
  const insight = proteinNoiseInsight(profile, checkInList);
  const historyStart = addDays(date, -(days - 1));
  const history = checkInList.filter((c) => isLogged(c) && c.date >= historyStart).reverse();
  const hiddenOlder = !premium && checkInList.some((c) => isLogged(c) && c.date < historyStart);
  const lost = profile.startWeight - profile.currentWeight;

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: PAD, gap: 14 }}>
        <H1>Progress</H1>

        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <H2>Keep zone</H2>
            {avg != null && (
              <Muted>
                7-day avg {avg} {profile.unit}
              </Muted>
            )}
          </View>
          {premium && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {([7, 30, 90] as const).map((r) => (
                <Chip key={r} label={`${r}d`} selected={range === r} onPress={() => setRange(r)} />
              ))}
            </View>
          )}
          <KeepZoneChart checkIns={checkInList} goalWeight={profile.goalWeight} endDate={date} days={days} />
          {lost > 0 && (
            <Muted>
              You’re holding a {Math.round(lost * 10) / 10} {profile.unit} result. 💪
            </Muted>
          )}
        </Card>

        {premium ? (
          <Card style={{ gap: 6 }}>
            <H2>Insight</H2>
            <Muted>{insight ?? 'Log protein and food noise for a week to unlock your first personal insight.'}</Muted>
          </Card>
        ) : (
          <Locked title="Personal insights" body="See what actually drives your food noise and cravings — from your own data." onUnlock={() => router.push('/paywall')} />
        )}

        <H2>History</H2>
        {history.length === 0 && <Muted>No check-ins yet.</Muted>}
        {history.map((c) => (
          <Card key={c.date} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 }}>
            <Text style={s.label}>{parseISODate(c.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
            <Text style={{ color: C.muted }}>
              {[
                c.weight != null && `${c.weight} ${profile.unit}`,
                c.protein > 0 && `${c.protein} g`,
                c.foodNoise != null && `noise ${c.foodNoise}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </Card>
        ))}
        {hiddenOlder && <Locked title="Full history" body="Free shows the last 7 days. Steady+ keeps everything, with 30- and 90-day trends." onUnlock={() => router.push('/paywall')} />}
      </ScrollView>
    </SafeAreaView>
  );
}
