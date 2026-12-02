import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { parseISODate, today } from '@/lib/dates.ts';
import { weeklyPlan } from '@/lib/insights.ts';
import {
  EXERCISES,
  LEVEL_LABEL,
  ROUTINES,
  exercise,
  itemLabel,
  nextRoutine,
  routineMinutes,
  sessionsThisWeek,
  weekDays,
  type Level,
  type Routine,
} from '@/lib/workouts.ts';
import { useStore } from '@/state/store';
import { Button, Card, Chip, H1, H2, Muted, useStyles } from '@/ui/components';
import { ExerciseFigure } from '@/ui/ExerciseFigure';
import { PAD, useColors } from '@/ui/theme';

export default function Move() {
  const C = useColors();
  const s = useStyles();
  const { profile, checkInList, premium, workoutLog, updateProfile } = useStore();
  const [openEx, setOpenEx] = useState<string | null>(null);
  const [openRoutine, setOpenRoutine] = useState<string | null>(null);
  if (!profile) return null;

  const date = today();
  const level: Level = profile.strengthLevel ?? 1;
  const target = premium ? weeklyPlan(profile, checkInList, date).strengthSessions : 2;
  const done = sessionsThisWeek(workoutLog, date);
  const doneDates = new Set(done.map((w) => w.date));
  const next = nextRoutine(workoutLog, level, premium);

  const start = (r: Routine) => router.push({ pathname: '/workout', params: { id: r.id } });

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: PAD, gap: 14 }}>
        <H1>Move</H1>

        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <H2>Strength this week</H2>
            <Text style={[s.label, { color: done.length >= target ? C.brand : C.ink }]}>
              {done.length} of {target}
              {done.length >= target ? ' ✓' : ''}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {weekDays(date).map((d) => {
              const did = doneDates.has(d);
              const isToday = d === date;
              return (
                <View key={d} style={{ alignItems: 'center', gap: 4 }}>
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: did ? C.brand : 'transparent',
                      borderWidth: isToday ? 2 : 1,
                      borderColor: did ? C.brand : isToday ? C.ink : C.line,
                    }}>
                    <Text maxFontSizeMultiplier={1.3} style={{ color: did ? C.onBrand : C.muted, fontWeight: '700' }}>{did ? '✓' : ''}</Text>
                  </View>
                  <Text style={{ fontSize: 12, color: isToday ? C.ink : C.muted, fontWeight: isToday ? '700' : '400' }}>
                    {parseISODate(d).toLocaleDateString('en-US', { weekday: 'narrow' })}
                  </Text>
                </View>
              );
            })}
          </View>
          <Muted style={{ fontSize: 14 }}>
            Strength training protects the muscle you kept while losing weight — the biggest single help in not regaining it.
          </Muted>
        </Card>

        <Card style={{ gap: 10, borderColor: C.brand, borderWidth: 2 }}>
          <Muted style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.8 }}>Up next</Muted>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <ExerciseFigure ex={exercise(next.items[0].ex)} size={84} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.h2}>{next.name}</Text>
              <Muted style={{ fontSize: 14 }}>
                {routineMinutes(next)} min · {next.items.length} exercises · {LEVEL_LABEL[next.level]}
              </Muted>
            </View>
          </View>
          <Muted>{next.description}</Muted>
          <Button label="Start workout" onPress={() => start(next)} />
        </Card>

        <View style={{ gap: 8 }}>
          <H2>Your level</H2>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {([1, 2, 3] as Level[]).map((l) => (
              <Chip key={l} label={LEVEL_LABEL[l]} selected={level === l} onPress={() => updateProfile({ strengthLevel: l })} />
            ))}
          </View>
          <Muted style={{ fontSize: 13 }}>Move up when the routines feel easy for the last few reps.</Muted>
        </View>

        <H2>All routines</H2>
        {ROUTINES.map((r) => {
          const locked = !premium && !r.free;
          const open = openRoutine === r.id;
          return (
            <Card key={r.id} style={{ gap: 10, opacity: locked ? 0.75 : 1 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                onPress={() => (locked ? router.push('/paywall') : setOpenRoutine(open ? null : r.id))}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>
                    {locked ? '🔒 ' : ''}
                    {r.name}
                  </Text>
                  <Muted style={{ fontSize: 13 }}>
                    {routineMinutes(r)} min · {LEVEL_LABEL[r.level]} · {r.rounds} rounds
                  </Muted>
                </View>
                {!locked && <Text style={{ color: C.muted }}>{open ? '▴' : '▾'}</Text>}
              </Pressable>
              {open && (
                <>
                  <Muted>{r.description}</Muted>
                  {r.items.map((it) => (
                    <View key={it.ex} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ color: C.ink, fontSize: 15 }}>{exercise(it.ex).name}</Text>
                      <Text style={{ color: C.muted, fontSize: 15 }}>{itemLabel(it)}</Text>
                    </View>
                  ))}
                  <Button label="Start" onPress={() => start(r)} />
                </>
              )}
            </Card>
          );
        })}
        {!premium && (
          <Button label="Unlock all 8 routines with Steady+" variant="ghost" onPress={() => router.push('/paywall')} />
        )}

        <H2>Exercise guide</H2>
        {EXERCISES.map((e) => {
          const open = openEx === e.id;
          return (
            <Card key={e.id} style={{ gap: 10 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                onPress={() => setOpenEx(open ? null : e.id)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <ExerciseFigure ex={e} size={56} animate={open} />
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>{e.name}</Text>
                  <Muted style={{ fontSize: 13 }}>
                    {e.focus} · {e.equipment}
                  </Muted>
                </View>
                <Text style={{ color: C.muted }}>{open ? '▴' : '▾'}</Text>
              </Pressable>
              {open && (
                <View style={{ gap: 6 }}>
                  <View style={{ alignItems: 'center' }}>
                    <ExerciseFigure ex={e} size={180} />
                  </View>
                  {e.cues.map((c, i) => (
                    <Text key={c} style={{ fontSize: 15, color: C.ink, lineHeight: 21 }}>
                      {i + 1}. {c}
                    </Text>
                  ))}
                  <Muted>
                    <Text style={{ fontWeight: '700', color: C.ink }}>Easier: </Text>
                    {e.easier}
                  </Muted>
                  <Muted>
                    <Text style={{ fontWeight: '700', color: C.ink }}>Harder: </Text>
                    {e.harder}
                  </Muted>
                </View>
              )}
            </Card>
          );
        })}

        <Muted style={{ fontSize: 12 }}>
          Check with your clinician before starting a new exercise routine. Stop if anything causes sharp pain, dizziness or chest discomfort.
        </Muted>
      </ScrollView>
    </SafeAreaView>
  );
}
