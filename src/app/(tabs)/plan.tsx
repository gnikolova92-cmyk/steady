import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { parseISODate, today } from '@/lib/dates.ts';
import { weeklyPlan } from '@/lib/insights.ts';
import { useStore } from '@/state/store';
import { Button, Card, H1, H2, Locked, Muted, useStyles } from '@/ui/components';
import { PAD, useColors } from '@/ui/theme';

export default function Plan() {
  const C = useColors();
  const s = useStyles();
  const store = useStore();
  const { profile, checkInList, premium, taper } = store;
  const [dose, setDose] = useState('');
  const [note, setNote] = useState('');
  if (!profile) return null;

  const plan = weeklyPlan(profile, checkInList, today());

  function addStep() {
    if (!dose.trim()) return;
    store.addTaperStep({ date: today(), dose: dose.trim(), note: note.trim() });
    setDose('');
    setNote('');
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: PAD, gap: 14 }} keyboardShouldPersistTaps="handled">
        <H1>Your plan</H1>

        {premium ? (
          <Card style={{ gap: 12 }}>
            <H2>This week</H2>
            <Row icon="🎯" text={plan.focus} />
            <Row icon="🥩" text={`${plan.proteinTarget} g protein a day`} />
            <Row icon="🏋️" text={`${plan.strengthSessions} strength sessions (20 min each)`} />
            <Button label="Start a workout →" variant="ghost" onPress={() => router.push('/move')} />
          </Card>
        ) : (
          <Locked title="Weekly Keep Plan" body="A protein target, strength sessions and one habit focus — adjusted every Monday to your trend." onUnlock={() => router.push('/paywall')} />
        )}

        {premium ? (
          <Card style={{ gap: 12 }}>
            <H2>Taper log</H2>
            <Muted>Log each dose change your clinician agrees with you. Steady shows how appetite and weight respond.</Muted>
            {taper.map((t) => (
              <View key={t.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>
                    {parseISODate(t.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {t.dose}
                  </Text>
                  {!!t.note && <Muted>{t.note}</Muted>}
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${t.dose}`} onPress={() => store.removeTaperStep(t.id)} hitSlop={8}>
                  <Text style={{ color: C.muted }}>✕</Text>
                </Pressable>
              </View>
            ))}
            <TextInput value={dose} onChangeText={setDose} placeholder="Dose, e.g. 1 mg weekly" placeholderTextColor={C.muted} style={s.input} />
            <TextInput value={note} onChangeText={setNote} placeholder="Note (optional)" placeholderTextColor={C.muted} style={s.input} />
            <Button label="Add dose step" onPress={addStep} disabled={!dose.trim()} />
          </Card>
        ) : (
          <Locked title="Taper tracker" body="Log dose steps and see appetite and weight around each change." onUnlock={() => router.push('/paywall')} />
        )}

        <Card style={{ gap: 8 }}>
          <H2>Doctor report</H2>
          <Muted>A PDF summary of your weight trend, appetite, protein and dose changes to bring to your next appointment.</Muted>
          <Button label={premium ? 'Open doctor report' : '🔒 Doctor report with Steady+'} onPress={() => router.push(premium ? '/report' : '/paywall')} />
        </Card>


        <Card style={{ gap: 8 }}>
          <H2>Settings</H2>
          <Muted>
            {premium ? 'Steady+' : 'Free'} · goal {profile.goalWeight} {profile.unit} · {profile.proteinTarget} g protein
          </Muted>
          <Button label="Goals, reminders & backup →" variant="ghost" onPress={() => router.push('/settings')} />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ icon, text }: { icon: string; text: string }) {
  const s = useStyles();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Text style={{ fontSize: 20 }}>{icon}</Text>
      <Text style={[s.label, { flex: 1, fontWeight: '500', lineHeight: 21 }]}>{text}</Text>
    </View>
  );
}
