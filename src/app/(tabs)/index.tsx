import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { today } from '@/lib/dates.ts';
import { checkInStreak, daysOffGlp, keepZone, regainAlert, weeklyPlan } from '@/lib/insights.ts';
import { showRecapOnToday, weeklyRecap } from '@/lib/recap.ts';
import { nextRoutine, routineMinutes, sessionsThisWeek } from '@/lib/workouts.ts';
import { tap } from '@/state/feedback';
import { useStore } from '@/state/store';
import { Button, Card, H1, H2, Muted, Scale, useStyles } from '@/ui/components';
import { DeniedNote, useReminderToggle } from '@/ui/ReminderSettings';
import { PAD, useColors } from '@/ui/theme';

export default function Today() {
  const C = useColors();
  const s = useStyles();
  const { profile, todayCheckIn, checkInList, updateCheckIn, addProtein, premium, paywallPending, clearPaywallPending, workoutLog, recapDismissed, dismissRecap } = useStore();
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
  const recap = weeklyRecap(profile, checkInList, workoutLog, date);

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
          <Stat
            value={profile.unit === 'lb' ? `${Math.round(zone.low)}–${Math.round(zone.high)}` : `${zone.low}–${zone.high}`}
            label={`keep zone (${profile.unit})`}
          />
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

        {recap && showRecapOnToday(date, recap, recapDismissed) && (
          <Card style={{ gap: 8, backgroundColor: C.brand, borderColor: C.brand }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: C.onBrandMuted, fontSize: 13, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' }}>{recap.title}</Text>
                <Text style={{ color: C.onBrand, fontSize: 22, fontWeight: '800' }}>{recap.headline}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Hide weekly recap" onPress={() => dismissRecap(recap.weekStart)} hitSlop={12}>
                <Text style={{ color: C.onBrandMuted, fontSize: 18 }}>✕</Text>
              </Pressable>
            </View>
            <Text style={{ color: C.onBrand, fontSize: 15 }}>{recap.highlights.slice(0, 3).join(' · ')}</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push('/recap')} hitSlop={8}>
              <Text style={{ color: C.onBrand, fontWeight: '800', fontSize: 16, marginTop: 4 }}>See and share your week →</Text>
            </Pressable>
          </Card>
        )}

        {!reminders.asked && (
          <Card style={{ gap: 10, backgroundColor: C.brandSoft, borderColor: C.brandSoft }}>
            <H2>🔔 Want a daily nudge?</H2>
            <Muted style={{ color: C.ink }}>A daily check-in is how Steady spots a trend early. One reminder a day, plus your Monday recap.</Muted>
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
                <Button
                  label={`+${g} g`}
                  variant="primary"
                  onPress={() => {
                    tap();
                    addProtein(g);
                  }}
                />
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
  const C = useColors();
  return (
    <Card style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 10, alignItems: 'center', gap: 2 }}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Muted style={{ fontSize: 12, textAlign: 'center' }}>{label}</Muted>
    </Card>
  );
}
