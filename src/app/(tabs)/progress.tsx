import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addDays, parseISODate, today } from '@/lib/dates.ts';
import { healthAverages, sleepAppetiteInsight } from '@/lib/health.ts';
import { weeklyRecap } from '@/lib/recap.ts';
import { isLogged, proteinNoiseInsight, sevenDayAverage } from '@/lib/insights.ts';
import { useStore } from '@/state/store';
import { Button, Card, Chip, H1, H2, Locked, Muted, useStyles } from '@/ui/components';
import { KeepZoneChart } from '@/ui/KeepZoneChart';
import { PAD, useColors } from '@/ui/theme';

const FREE_DAYS = 7;

export default function Progress() {
  const C = useColors();
  const s = useStyles();
  const { profile, checkInList, premium, health, workoutLog } = useStore();
  const [range, setRange] = useState<7 | 30 | 90>(7);
  if (!profile) return null;

  const date = today();
  const days = premium ? range : FREE_DAYS;
  const avg = sevenDayAverage(checkInList, date);
  const insight = proteinNoiseInsight(profile, checkInList) ?? sleepAppetiteInsight(checkInList, health);
  const week = healthAverages(health, addDays(date, -6), date);
  const hasHealth = week.steps != null || week.sleepHours != null;
  const historyStart = addDays(date, -(days - 1));
  const history = checkInList.filter((c) => isLogged(c) && c.date >= historyStart).reverse();
  const hiddenOlder = !premium && checkInList.some((c) => isLogged(c) && c.date < historyStart);
  const lost = profile.startWeight - profile.currentWeight;
  const logged = new Set(checkInList.filter(isLogged).map((c) => c.date));
  // Unlogged days in the editable window (last 7 days), newest first.
  const missing = Array.from({ length: FREE_DAYS }, (_, i) => addDays(date, -i)).filter((d) => !logged.has(d) && d !== date && d >= profile.createdAt);
  const openDay = (d: string) => router.push({ pathname: '/day', params: { date: d } });
  const recap = weeklyRecap(profile, checkInList, workoutLog, date);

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

        {recap && (
          <Card style={{ gap: 8 }}>
            <Muted style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.8 }}>Last week · {recap.title}</Muted>
            <H2>{recap.headline}</H2>
            {recap.highlights.map((h) => (
              <Text key={h} style={{ color: C.ink, fontSize: 15 }}>
                • {h}
              </Text>
            ))}
            <Button label="Share your week" variant="ghost" onPress={() => router.push('/recap')} />
          </Card>
        )}

        {hasHealth && (
          <Card style={{ gap: 8 }}>
            <H2>Steps & sleep</H2>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 22, fontWeight: '800', color: C.ink }}>{week.steps != null ? week.steps.toLocaleString() : '—'}</Text>
                <Muted style={{ fontSize: 13 }}>steps a day (7-day avg)</Muted>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 22, fontWeight: '800', color: C.ink }}>{week.sleepHours != null ? `${week.sleepHours} h` : '—'}</Text>
                <Muted style={{ fontSize: 13 }}>sleep a night (7-day avg)</Muted>
              </View>
            </View>
            <Muted style={{ fontSize: 12 }}>From Apple Health</Muted>
          </Card>
        )}

        <H2>History</H2>
        {history.length === 0 && <Muted>No check-ins yet.</Muted>}
        {missing.length > 0 && (
          <View style={{ gap: 6 }}>
            <Muted style={{ fontSize: 14 }}>Missed a day? Tap to fill it in:</Muted>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {missing.map((d) => (
                <Chip key={d} label={parseISODate(d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })} selected={false} onPress={() => openDay(d)} />
              ))}
            </View>
          </View>
        )}
        {history.map((c) => (
          <Pressable key={c.date} accessibilityRole="button" accessibilityHint="Edit this day" onPress={() => openDay(c.date)}>
            <Card style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, gap: 8 }}>
              <Text style={s.label}>{parseISODate(c.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
              <Text style={{ color: C.muted, flex: 1, textAlign: 'right' }}>
                {[
                  c.weight != null && `${c.weight} ${profile.unit}${c.weightFromHealth ? ' (Health)' : ''}`,
                  c.protein > 0 && `${c.protein} g`,
                  c.foodNoise != null && `noise ${c.foodNoise}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
              <Text style={{ color: C.muted }}>›</Text>
            </Card>
          </Pressable>
        ))}
        {hiddenOlder && <Locked title="Full history" body="Free shows the last 7 days. Steady+ keeps everything, with 30- and 90-day trends." onUnlock={() => router.push('/paywall')} />}
      </ScrollView>
    </SafeAreaView>
  );
}
