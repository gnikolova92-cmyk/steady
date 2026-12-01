import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { today } from '@/lib/dates.ts';
import { checkInStreak, daysOffGlp, keepZone, regainAlert, weeklyPlan } from '@/lib/insights.ts';
import { nextRoutine, routineMinutes, sessionsThisWeek } from '@/lib/workouts.ts';
import { useStore } from '@/state/store';
import { Button, Card, H1, H2, Muted, Scale, s } from '@/ui/components';
import { DeniedNote, useReminderToggle } from '@/ui/ReminderSettings';
import { C, PAD } from '@/ui/theme';

export default function Today() {
  const { profile, todayCheckIn, checkInList, updateCheckIn, addProtein, premium, paywallPending, clearPaywallPending, workoutLog } = useStore();
  const date = today();
  const { reminders, apply: applyReminders, denied } = useReminderToggle();

  useEffect(() => {
    if (paywallPending) {
      clearPaywallPending();
      router.push('/paywall');
    }
  }, [paywallPending, clearPaywallPending]);
  // Draft text while editing; null means "show the saved value".
  const [draft, setDraft] = useState<string | null>(null);
  const weight = draft ?? todayCheckIn.weight?.toString() ?? '';

  if (!profile) return null;

  const streak = checkInStreak(checkInList, date);
  const off = daysOffGlp(profile, date);
  const alert = regainAlert(profile, checkInList, date);
  const zone = keepZone(profile.goalWeight);
  const proteinPct = Math.min(1, todayCheckIn.protein / profile.proteinTarget);
  const strengthTarget = premium ? weeklyPlan(profile, checkInList, date).strengthSessions : 2;
  const strengthDone = sessionsThisWeek(workoutLog, date).length;
  const nextUp = nextRoutine(workoutLog, profile.strengthLevel ?? 1, premium);

  function saveWeight() {
    const n = parseFloat(weight.replace(',', '.'));
    if (Number.isFinite(n) && n > 20 && n < 700) updateCheckIn(date, { weight: n });
    setDraft(null);
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: PAD, gap: 14 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <H1>Today</H1>
          <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings')} hitSlop={12}>
            <Text style={{ fontSize: 24, color: C.muted }}>⚙︎</Text>
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Stat value={`${streak}🔥`} label="day streak" />
          {off != null ? <Stat value={`${off}`} label="days off GLP-1" /> : <Stat value={profile.status === 'tapering' ? 'Tapering' : 'On'} label="GLP-1 status" />}
          <Stat value={`${zone.low}–${zone.high}`} label={`keep zone (${profile.unit})`} />
        </View>

        {alert && (
          <Card style={{ backgroundColor: C.warnSoft, borderColor: C.warnSoft, gap: 8 }}>
            <Text style={[s.h2, { color: C.warn }]}>⚠️ Early regain signal</Text>
            {premium ? (
              <Muted style={{ color: C.ink }}>{alert.message}</Muted>
            ) : (
              <>
                <Muted style={{ color: C.ink }}>Steady spotted a trend worth acting on this week.</Muted>
                <Button label="See what changed" onPress={() => router.push('/paywall')} />
              </>
            )}
          </Card>
        )}

        {!reminders.asked && (
          <Card style={{ gap: 10, backgroundColor: C.brandSoft, borderColor: C.brandSoft }}>
            <H2>🔔 Want a daily nudge?</H2>
            <Muted style={{ color: C.ink }}>People who check in daily spot regain weeks earlier. One reminder a day, plus your Monday plan.</Muted>
            <Button label="Remind me at 8:00 am" onPress={() => applyReminders({ daily: true, hour: 8, minute: 0, weeklyPlan: true, streakSaver: true })} />
            <Button label="Not now" variant="ghost" onPress={() => applyReminders({})} />
            {denied && <DeniedNote />}
          </Card>
        )}

        <Card style={{ gap: 16 }}>
          <H2>15-second check-in</H2>
          <View style={{ gap: 6 }}>
            <Text style={s.label}>Weight ({profile.unit})</Text>
            <TextInput
              value={weight}
              onChangeText={setDraft}
              onBlur={saveWeight}
              onSubmitEditing={saveWeight}
              keyboardType="decimal-pad"
              returnKeyType="done"
              placeholder="Optional"
              placeholderTextColor={C.muted}
              style={s.input}
              accessibilityLabel="Today's weight"
            />
          </View>
          <Scale label="Appetite" value={todayCheckIn.appetite} onChange={(v) => updateCheckIn(date, { appetite: v })} low="Barely hungry" high="Very hungry" />
          <Scale label="Food noise" value={todayCheckIn.foodNoise} onChange={(v) => updateCheckIn(date, { foodNoise: v })} low="Quiet" high="Loud" />
          <Scale label="Mood" value={todayCheckIn.mood} onChange={(v) => updateCheckIn(date, { mood: v })} low="Low" high="Great" />
        </Card>

        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <H2>Protein</H2>
            <Text style={s.label}>
              {todayCheckIn.protein} / {profile.proteinTarget} g
            </Text>
          </View>
          <View style={{ height: 10, backgroundColor: C.line, borderRadius: 5, overflow: 'hidden' }}>
            <View style={{ width: `${proteinPct * 100}%`, height: '100%', backgroundColor: proteinPct >= 1 ? C.gold : C.brand }} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[10, 20, 30].map((g) => (
              <View key={g} style={{ flex: 1 }}>
                <Button label={`+${g} g`} variant="primary" onPress={() => addProtein(g)} />
              </View>
            ))}
          </View>
          <Button
            label={todayCheckIn.protein >= profile.proteinTarget ? 'Protein ideas for tomorrow →' : `What to eat for ${profile.proteinTarget - todayCheckIn.protein} g more →`}
            variant="ghost"
            onPress={() => router.push('/protein')}
          />
          {todayCheckIn.protein > 0 && <Button label="Undo 10 g" variant="ghost" onPress={() => addProtein(-10)} />}
        </Card>

        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <H2>Strength</H2>
            <Text style={s.label}>
              {strengthDone} of {strengthTarget} this week{strengthDone >= strengthTarget ? ' ✓' : ''}
            </Text>
          </View>
          {strengthDone < strengthTarget ? (
            <Button
              label={`Start ${nextUp.name} · ${routineMinutes(nextUp)} min`}
              variant="ghost"
              onPress={() => router.push({ pathname: '/workout', params: { id: nextUp.id } })}
            />
          ) : (
            <Muted>Weekly goal done. Extra sessions are a bonus, not a must.</Muted>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <Card style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 10, alignItems: 'center', gap: 2 }}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Muted style={{ fontSize: 12, textAlign: 'center' }}>{label}</Muted>
    </Card>
  );
}
