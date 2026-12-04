import { router, useLocalSearchParams } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { today } from '@/lib/dates.ts';
import { weeklyPlan } from '@/lib/insights.ts';
import { initialPlayer, playerReducer, progress, secondsLeft, type PlayerAction, type PlayerState } from '@/lib/player.ts';
import { buildSteps, exercise, itemLabel, routine, routineMinutes, sessionsThisWeek } from '@/lib/workouts.ts';
import { success, useChime } from '@/state/feedback';
import { useStore } from '@/state/store';
import { Button, Card, H1, Locked, Muted, useStyles } from '@/ui/components';
import { ExerciseFigure } from '@/ui/ExerciseFigure';
import { PAD, useColors } from '@/ui/theme';

export default function WorkoutPlayer() {
  const C = useColors();
  const s = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = routine(String(id));
  const { profile, checkInList, premium, workoutLog, logWorkout, updateProfile } = useStore();
  const steps = useMemo(() => (r ? buildSteps(r) : []), [r]);
  const [state, dispatch] = useReducer(
    (st: PlayerState, a: PlayerAction) => playerReducer(steps, st, a),
    steps,
    (st) => initialPlayer(st, Date.now()),
  );
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [showTip, setShowTip] = useState(false);
  const [started, setStarted] = useState(false);
  const logged = useRef(false);
  const soundOn = profile?.workoutSound !== false;
  const chime = useChime(soundOn);

  // The screen stays on for the whole workout (phone app only; browsers handle this themselves).
  useEffect(() => {
    if (!started || (Platform.OS !== 'ios' && Platform.OS !== 'android')) return;
    activateKeepAwakeAsync('workout').catch(() => {});
    return () => {
      deactivateKeepAwake('workout').catch(() => {});
    };
  }, [started]);

  // A rest or hold that ran out on its own: chime + buzz so people can look away from the phone.
  useEffect(() => {
    if (state.autoAdvances === 0) return;
    chime();
    success();
  }, [state.autoAdvances, chime]);

  // Drive countdowns.
  useEffect(() => {
    if (state.endsAt == null) return;
    const t = setInterval(() => dispatch({ type: 'tick', now: Date.now() }), 250);
    return () => clearInterval(t);
  }, [state.endsAt]);

  // Save the session once, the moment the last exercise finishes.
  useEffect(() => {
    if (state.done && r && !logged.current) {
      logged.current = true;
      logWorkout(r.id);
      success();
    }
  }, [state.done, r, logWorkout]);

  if (!r || !profile) return null;
  const now = () => Date.now();
  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/move');
  }

  if (!premium && !r.free) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, padding: PAD, gap: 12 }}>
        <Locked title={r.name} body="This routine is part of Steady+. The two starter routines are free." onUnlock={() => router.replace('/paywall')} />
        <Button label="Back" variant="ghost" onPress={close} />
      </SafeAreaView>
    );
  }

  const target = premium ? weeklyPlan(profile, checkInList, today()).strengthSessions : 2;

  if (state.done) {
    const thisWeek = sessionsThisWeek(workoutLog, today()).length;
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={{ flex: 1, padding: PAD, justifyContent: 'center', gap: 16 }}>
          <Text style={{ fontSize: 64, textAlign: 'center' }}>💪</Text>
          <H1>Workout done!</H1>
          <Muted style={{ fontSize: 17 }}>
            {r.name} is in the bag. That’s {thisWeek} of {target} strength sessions this week
            {thisWeek >= target ? ' — weekly goal reached.' : '.'}
          </Muted>
          <Muted>Strength work is what keeps your metabolism and muscle on your side after GLP-1. Nice work.</Muted>
        </View>
        <View style={{ padding: PAD }}>
          <Button label="Done" onPress={close} />
        </View>
      </SafeAreaView>
    );
  }

  if (!started) {
    const thisWeek = sessionsThisWeek(workoutLog, today()).length;
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
        <ScrollView contentContainerStyle={{ padding: PAD, gap: 14 }}>
          <Text style={{ fontSize: 52, marginTop: 8 }}>💪</Text>
          <H1>{r.name}</H1>
          <Muted style={{ fontSize: 16 }}>
            About {routineMinutes(r)} min · {r.items.length} exercises · {r.rounds} {r.rounds === 1 ? 'round' : 'rounds'}
          </Muted>
          <Muted>{r.description}</Muted>
          <Card style={{ gap: 4 }}>
            {r.items.map((it, i) => (
              <View key={`${it.ex}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <ExerciseFigure ex={exercise(it.ex)} size={56} animate={false} />
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>{exercise(it.ex).name}</Text>
                  <Muted style={{ fontSize: 13 }}>{itemLabel(it)}</Muted>
                </View>
              </View>
            ))}
          </Card>
          <Muted style={{ fontSize: 14 }}>
            {thisWeek >= target ? `You’ve already done ${thisWeek} of ${target} sessions this week — this one’s a bonus.` : `This week: ${thisWeek} of ${target} sessions done.`} Each exercise shows how to do it, with easier and harder options. The screen stays on while you train.
          </Muted>
        </ScrollView>
        <View style={{ paddingHorizontal: PAD, paddingTop: 10, paddingBottom: 6, gap: 4, borderTopWidth: 1, borderTopColor: C.line }}>
          <Button label="Let’s go" onPress={() => setStarted(true)} />
          <Button label="I’ll do it later" variant="ghost" onPress={close} />
        </View>
      </SafeAreaView>
    );
  }

  const step = steps[state.i];
  const left = secondsLeft(state);
  const paused = state.pausedLeft != null;
  const totalEx = r.items.length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: step.kind === 'rest' ? C.brandSoft : C.bg }}>
      <View style={{ paddingHorizontal: PAD, gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Muted style={{ fontSize: 14 }}>
            {r.name} · Round {step.round} of {r.rounds}
          </Muted>
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: soundOn }}
            aria-checked={soundOn}
            accessibilityLabel="Workout sounds"
            onPress={() => updateProfile({ workoutSound: !soundOn })}
            hitSlop={12}
            style={{ marginLeft: 'auto', marginRight: 18 }}>
            <Text style={{ fontSize: 18, color: C.muted }}>{soundOn ? '🔔' : '🔕'}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={confirmQuit ? 'Tap again to end workout' : 'End workout'}
            onPress={() => (confirmQuit ? close() : setConfirmQuit(true))}
            hitSlop={12}>
            <Text style={{ fontSize: confirmQuit ? 15 : 22, color: confirmQuit ? C.warn : C.muted, fontWeight: confirmQuit ? '700' : '400' }}>
              {confirmQuit ? 'End workout?' : '✕'}
            </Text>
          </Pressable>
        </View>
        <View style={{ height: 6, backgroundColor: C.line, borderRadius: 3, overflow: 'hidden' }}>
          <View style={{ width: `${progress(steps, state) * 100}%`, height: '100%', backgroundColor: C.brand }} />
        </View>
      </View>

      {step.kind === 'rest' ? (
        <View style={{ flex: 1, padding: PAD, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <Text style={[s.label, { color: C.brand, textTransform: 'uppercase', letterSpacing: 1 }]}>Rest</Text>
          <Text style={{ fontSize: 88, fontWeight: '800', color: C.ink, fontVariant: ['tabular-nums'] }}>{left ?? 0}</Text>
          <Muted>Breathe. Sip some water.</Muted>
          <View style={{ marginTop: 16, alignItems: 'center', gap: 6 }}>
            <Muted style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.8 }}>Up next</Muted>
            <ExerciseFigure ex={exercise(step.next.ex)} size={110} />
            <Text style={s.h2}>{exercise(step.next.ex).name}</Text>
            <Muted>{itemLabel(step.next)}</Muted>
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: PAD, gap: 14, alignItems: 'center' }}>
          <ExerciseFigure ex={exercise(step.item.ex)} size={220} />
          <Muted style={{ fontSize: 13 }}>
            Exercise {step.index + 1} of {totalEx}
          </Muted>
          <Text style={[s.h1, { textAlign: 'center' }]}>{exercise(step.item.ex).name}</Text>
          <Text style={{ fontSize: 40, fontWeight: '800', color: C.brand, fontVariant: ['tabular-nums'] }}>
            {step.item.seconds ? `${left ?? step.item.seconds} sec` : itemLabel(step.item)}
          </Text>
          <View style={{ alignSelf: 'stretch', gap: 6 }}>
            {exercise(step.item.ex).cues.map((c, i) => (
              <Text key={c} style={{ fontSize: 16, color: C.ink, lineHeight: 22 }}>
                {i + 1}. {c}
              </Text>
            ))}
          </View>
          <Pressable accessibilityRole="button" onPress={() => setShowTip(!showTip)} style={{ alignSelf: 'stretch' }}>
            <Text style={{ color: C.brand, fontWeight: '700', fontSize: 15 }}>{showTip ? 'Hide options ▴' : 'Too hard or too easy? ▾'}</Text>
          </Pressable>
          {showTip && (
            <View style={{ alignSelf: 'stretch', gap: 6 }}>
              <Muted>
                <Text style={{ fontWeight: '700', color: C.ink }}>Easier: </Text>
                {exercise(step.item.ex).easier}
              </Muted>
              <Muted>
                <Text style={{ fontWeight: '700', color: C.ink }}>Harder: </Text>
                {exercise(step.item.ex).harder}
              </Muted>
            </View>
          )}
        </ScrollView>
      )}

      <View style={{ padding: PAD, gap: 4 }}>
        {step.kind === 'rest' ? (
          <>
            <Button label="Skip rest" onPress={() => dispatch({ type: 'next', now: now() })} />
            <Button label={paused ? 'Resume' : 'Pause'} variant="ghost" onPress={() => dispatch({ type: paused ? 'resume' : 'pause', now: now() })} />
          </>
        ) : step.item.seconds ? (
          state.endsAt == null && !paused ? (
            <Button label={`Start ${step.item.seconds}-second hold`} onPress={() => dispatch({ type: 'start', now: now() })} />
          ) : (
            <>
              <Button label={paused ? 'Resume' : 'Pause'} onPress={() => dispatch({ type: paused ? 'resume' : 'pause', now: now() })} />
              <Button label="Finish early" variant="ghost" onPress={() => dispatch({ type: 'next', now: now() })} />
            </>
          )
        ) : (
          <Button label="Done — next" onPress={() => dispatch({ type: 'next', now: now() })} />
        )}
        {state.i > 0 && step.kind === 'exercise' && <Button label="Back" variant="ghost" onPress={() => dispatch({ type: 'back', now: now() })} />}
      </View>
    </SafeAreaView>
  );
}
