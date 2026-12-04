import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addDays, today } from '@/lib/dates.ts';
import { keepZone, suggestedProtein } from '@/lib/insights.ts';
import type { Fear, GlpStatus, Medication, WeightUnit } from '@/lib/types.ts';
import { useStore } from '@/state/store';
import { BackupCard } from '@/ui/BackupCard';
import { Button, Card, Chip, H1, Muted, useStyles } from '@/ui/components';
import { PAD, useColors } from '@/ui/theme';

const STATUS: { v: GlpStatus; label: string }[] = [
  { v: 'on', label: 'Still on it, planning to stop' },
  { v: 'tapering', label: 'Tapering down' },
  { v: 'stopped', label: 'Already stopped' },
];
const MEDS: { v: Medication; label: string }[] = [
  { v: 'semaglutide', label: 'Semaglutide (Ozempic®, Wegovy®)' },
  { v: 'tirzepatide', label: 'Tirzepatide (Mounjaro®, Zepbound®)' },
  { v: 'liraglutide', label: 'Liraglutide (Saxenda®)' },
  { v: 'oral', label: 'A GLP-1 pill' },
  { v: 'other', label: 'Other' },
];
const FEARS: { v: Fear; label: string }[] = [
  { v: 'regain', label: 'Gaining the weight back' },
  { v: 'food_noise', label: 'Food noise coming back' },
  { v: 'muscle', label: 'Losing muscle' },
  { v: 'cravings', label: 'Cravings and overeating' },
];
const STOP_AGO = [
  { label: 'This week', days: 3 },
  { label: '1–4 weeks ago', days: 14 },
  { label: '1–3 months ago', days: 60 },
  { label: '3+ months ago', days: 120 },
];

const STEPS = 5;

export default function Onboarding() {
  const C = useColors();
  const s = useStyles();
  const { setProfile, updateCheckIn } = useStore();
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<GlpStatus | null>(null);
  const [stopDays, setStopDays] = useState<number | null>(null);
  const [med, setMed] = useState<Medication | null>(null);
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [start, setStart] = useState('');
  const [current, setCurrent] = useState('');
  const [goal, setGoal] = useState('');
  const [fears, setFears] = useState<Fear[]>([]);
  const toggleFear = (f: Fear) => setFears((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));
  const [restoring, setRestoring] = useState(false);

  const num = (t: string) => {
    const n = parseFloat(t.replace(',', '.'));
    return Number.isFinite(n) && n > 20 && n < 700 ? n : null;
  };
  const weightsOk = num(start) != null && num(current) != null && num(goal) != null;

  const canNext = [
    status != null && (status !== 'stopped' || stopDays != null),
    med != null,
    weightsOk,
    fears.length > 0,
    true,
  ][step];

  function finish(openPaywall: boolean) {
    const d = today();
    const lastDose = status === 'stopped' && stopDays != null ? addDays(d, -stopDays) : null;
    const goalW = num(goal)!;
    setProfile({
      status: status!,
      medication: med!,
      lastDoseDate: lastDose,
      startWeight: num(start)!,
      currentWeight: num(current)!,
      goalWeight: goalW,
      unit,
      fear: fears[0],
      fears,
      proteinTarget: suggestedProtein(goalW, unit),
      createdAt: d,
    }, openPaywall);
    updateCheckIn(d, { weight: num(current)! });
  }

  const goalN = num(goal);
  const zone = goalN ? keepZone(goalN) : null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: PAD, paddingTop: 8 }}>
          {Array.from({ length: STEPS }).map((_, i) => (
            <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? C.brand : C.line }} />
          ))}
        </View>
        <ScrollView contentContainerStyle={{ padding: PAD, gap: 14, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          {step === 0 && (
            <>
              <H1>Keep the result you worked for.</H1>
              <Muted>Steady helps you hold your weight after GLP-1 medication. First — where are you right now?</Muted>
              {STATUS.map((o) => (
                <Chip key={o.v} label={o.label} selected={status === o.v} onPress={() => setStatus(o.v)} />
              ))}
              {status === 'stopped' && (
                <>
                  <Text style={[s.label, { marginTop: 8 }]}>When was your last dose?</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {STOP_AGO.map((o) => (
                      <Chip key={o.label} label={o.label} selected={stopDays === o.days} onPress={() => setStopDays(o.days)} />
                    ))}
                  </View>
                </>
              )}
            </>
          )}

          {step === 0 && (
            <View style={{ marginTop: 8, gap: 8 }}>
              {restoring ? <BackupCard restoreOnly /> : <Button label="New phone? Restore from a backup" variant="ghost" onPress={() => setRestoring(true)} />}
            </View>
          )}

          {step === 1 && (
            <>
              <H1>Which medication?</H1>
              <Muted>This only personalises your tips. Steady never gives dosing advice.</Muted>
              {MEDS.map((o) => (
                <Chip key={o.v} label={o.label} selected={med === o.v} onPress={() => setMed(o.v)} />
              ))}
            </>
          )}

          {step === 2 && (
            <>
              <H1>Your numbers</H1>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Chip label="kg" selected={unit === 'kg'} onPress={() => setUnit('kg')} />
                <Chip label="lb" selected={unit === 'lb'} onPress={() => setUnit('lb')} />
              </View>
              {[
                { label: 'Weight before GLP-1', v: start, set: setStart },
                { label: 'Weight today', v: current, set: setCurrent },
                { label: 'Weight you want to keep', v: goal, set: setGoal },
              ].map((f) => (
                <View key={f.label} style={{ gap: 6 }}>
                  <Text style={s.label}>{f.label}</Text>
                  <TextInput
                    value={f.v}
                    onChangeText={f.set}
                    keyboardType="decimal-pad"
                    placeholder={unit}
                    placeholderTextColor={C.muted}
                    style={s.input}
                    accessibilityLabel={f.label}
                  />
                </View>
              ))}
              {zone && (
                <Muted>
                  Your keep zone: {zone.low}–{zone.high} {unit}
                </Muted>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <H1>What worries you most?</H1>
              <Muted>Choose all that apply.</Muted>
              {FEARS.map((o) => (
                <Chip key={o.v} multi label={o.label} selected={fears.includes(o.v)} onPress={() => toggleFear(o.v)} />
              ))}
            </>
          )}

          {step === 4 && zone && (
            <>
              <H1>Your Keep Plan is ready</H1>
              <Card style={{ gap: 12 }}>
                <PlanRow icon="🎯" title={`Keep zone ${zone.low}–${zone.high} ${unit}`} body="A calm range, not a single number. Small daily swings are normal." />
                <PlanRow icon="🥩" title={`${suggestedProtein(goalN!, unit)} g protein a day`} body="Protecting muscle is the #1 thing that helps people keep weight off." />
                <PlanRow icon="🏋️" title="2 short strength sessions a week" body="20 minutes is enough." />
                <PlanRow icon="📈" title="Early warnings" body="Most regain happens in months 2–6. Steady spots the trend before the scale gets away from you." />
              </Card>
              <Muted style={{ fontSize: 12 }}>
                Steady is a wellness tracker, not medical advice. Follow your clinician’s plan for any medication changes.
              </Muted>
            </>
          )}
        </ScrollView>

        <View style={{ padding: PAD, gap: 4 }}>
          {step < STEPS - 1 ? (
            <Button label="Continue" disabled={!canNext} onPress={() => setStep(step + 1)} />
          ) : (
            <>
              <Button label="Start my plan" onPress={() => finish(true)} />
              <Button label="Continue with free version" variant="ghost" onPress={() => finish(false)} />
            </>
          )}
          {step > 0 && step < STEPS - 1 && <Button label="Back" variant="ghost" onPress={() => setStep(step - 1)} />}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function PlanRow({ icon, title, body }: { icon: string; title: string; body: string }) {
  const s = useStyles();
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Text style={{ fontSize: 24 }}>{icon}</Text>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={s.label}>{title}</Text>
        <Muted>{body}</Muted>
      </View>
    </View>
  );
}
