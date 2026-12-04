import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { parseDateInput, parseProteinInput, parseWeightInput } from '@/lib/backup.ts';
import { addDays, parseISODate, today } from '@/lib/dates.ts';
import { keepZone, suggestedProtein } from '@/lib/insights.ts';
import { MEDICATION_LABEL } from '@/lib/report.ts';
import type { GlpStatus, Medication, Profile } from '@/lib/types.ts';
import { LEVEL_LABEL, type Level } from '@/lib/workouts.ts';
import { useStore } from '@/state/store';
import { Button, Card, Chip, H1, H2, Muted, SheetHandle, useStyles } from '@/ui/components';
import { BackupCard } from '@/ui/BackupCard';
import { SubscriptionCard } from '@/ui/SubscriptionCard';
import { HealthCard } from '@/ui/HealthCard';
import { ReminderSettings } from '@/ui/ReminderSettings';
import { PAD, useColors } from '@/ui/theme';

const STATUS: { v: GlpStatus; label: string }[] = [
  { v: 'on', label: 'Still on it' },
  { v: 'tapering', label: 'Tapering' },
  { v: 'stopped', label: 'Stopped' },
];
const MEDS = Object.keys(MEDICATION_LABEL) as Medication[];
const DOSE_AGO = [
  { label: 'Today', days: 0 },
  { label: '1 week ago', days: 7 },
  { label: '2 weeks ago', days: 14 },
  { label: '1 month ago', days: 30 },
  { label: '3 months ago', days: 90 },
];

export default function Settings() {
  const C = useColors();
  const s = useStyles();
  const store = useStore();
  const { profile } = store;
  if (!profile) return null;

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/plan');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <SheetHandle />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAD, paddingTop: 4 }}>
        <H1>Settings</H1>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={12}>
          <Text style={{ fontSize: 22, color: C.muted }}>✕</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: PAD, gap: 14 }} keyboardShouldPersistTaps="handled">
        <GoalCard profile={profile} />
        <ProteinCard profile={profile} />
        <MedicationCard profile={profile} />

        <Card style={{ gap: 12 }}>
          <H2>Preferences</H2>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Vegetarian</Text>
              <Muted style={{ fontSize: 13 }}>Protein guide shows only vegetarian foods and meals</Muted>
            </View>
            <Switch
              accessibilityLabel="Vegetarian"
              value={!!profile.vegetarian}
              onValueChange={(v) => store.updateProfile({ vegetarian: v })}
              trackColor={{ true: C.brand, false: C.line }}
              thumbColor="#fff"
            />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Workout sounds</Text>
              <Muted style={{ fontSize: 13 }}>A chime when a rest or hold ends (follows the silent switch)</Muted>
            </View>
            <Switch
              accessibilityLabel="Workout sounds"
              value={profile.workoutSound !== false}
              onValueChange={(v) => store.updateProfile({ workoutSound: v })}
              trackColor={{ true: C.brand, false: C.line }}
              thumbColor="#fff"
            />
          </View>
          <Text style={s.label}>Strength level</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {([1, 2, 3] as Level[]).map((l) => (
              <Chip key={l} label={LEVEL_LABEL[l]} selected={(profile.strengthLevel ?? 1) === l} onPress={() => store.updateProfile({ strengthLevel: l })} />
            ))}
          </View>
        </Card>

        <Card style={{ gap: 12 }}>
          <H2>Reminders</H2>
          <ReminderSettings />
        </Card>

        <HealthCard />

        <BackupCard />

        <SubscriptionCard />

        <DeleteCard />

        <Muted style={{ fontSize: 12 }}>Steady is a wellness tracker, not medical advice. Your data stays on this device unless you export it.</Muted>
      </ScrollView>
      <View style={{ paddingHorizontal: PAD, paddingTop: 10, paddingBottom: 6, gap: 4, borderTopWidth: 1, borderTopColor: C.line }}>
        <Button label="Done" onPress={close} />
        <Muted style={{ fontSize: 12, textAlign: 'center' }}>Changes are saved automatically.</Muted>
      </View>
    </SafeAreaView>
  );
}

/** A number field that saves on blur and shows an error instead of saving bad input. */
function NumberField({
  label,
  value,
  suffix,
  parse,
  onSave,
  errorText,
}: {
  label: string;
  value: number;
  suffix: string;
  parse: (t: string) => number | null;
  onSave: (n: number) => void;
  errorText: string;
}) {
  const C = useColors();
  const s = useStyles();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState(false);
  function commit() {
    if (draft == null) return;
    const n = parse(draft);
    if (n == null) return setError(true);
    onSave(n);
    setDraft(null);
    setError(false);
  }
  return (
    <View style={{ gap: 6, flex: 1, minWidth: 140 }}>
      <Text style={s.label}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput
          value={draft ?? String(value)}
          onChangeText={(t) => {
            setDraft(t);
            setError(false);
          }}
          onBlur={commit}
          onSubmitEditing={commit}
          keyboardType="decimal-pad"
          returnKeyType="done"
          style={[s.input, { flex: 1, minWidth: 0 }, error && { borderColor: C.warn }]}
          accessibilityLabel={label}
        />
        <Text style={{ color: C.muted, fontSize: 16 }}>{suffix}</Text>
      </View>
      {error && <Text style={{ color: C.warn, fontSize: 13 }}>{errorText}</Text>}
    </View>
  );
}

function GoalCard({ profile }: { profile: Profile }) {
  const { updateProfile, setUnit } = useStore();
  const zone = keepZone(profile.goalWeight);
  return (
    <Card style={{ gap: 12 }}>
      <H2>Weight & goal</H2>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="kg" selected={profile.unit === 'kg'} onPress={() => setUnit('kg')} />
        <Chip label="lb" selected={profile.unit === 'lb'} onPress={() => setUnit('lb')} />
      </View>
      <Muted style={{ fontSize: 13 }}>Switching units converts all your past weights too.</Muted>
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
        <NumberField
          key={`start-${profile.unit}`}
          label="Before GLP-1"
          value={profile.startWeight}
          suffix={profile.unit}
          parse={parseWeightInput}
          onSave={(n) => updateProfile({ startWeight: n })}
          errorText="Enter a weight like 98.5"
        />
        <NumberField
          key={`goal-${profile.unit}`}
          label="Weight to keep"
          value={profile.goalWeight}
          suffix={profile.unit}
          parse={parseWeightInput}
          onSave={(n) => updateProfile({ goalWeight: n })}
          errorText="Enter a weight like 78"
        />
      </View>
      <Muted>
        Keep zone: {zone.low}–{zone.high} {profile.unit}
      </Muted>
    </Card>
  );
}

function ProteinCard({ profile }: { profile: Profile }) {
  const { updateProfile } = useStore();
  const suggested = suggestedProtein(profile.goalWeight, profile.unit);
  return (
    <Card style={{ gap: 12 }}>
      <H2>Protein target</H2>
      <NumberField
        key={`protein-${profile.proteinTarget}`}
        label="Grams per day"
        value={profile.proteinTarget}
        suffix="g"
        parse={(t) => {
          const n = parseProteinInput(t);
          return n != null && n >= 30 && n <= 300 ? n : null;
        }}
        onSave={(n) => updateProfile({ proteinTarget: n })}
        errorText="Enter a number between 30 and 300"
      />
      {suggested !== profile.proteinTarget && (
        <Button label={`Use suggested ${suggested} g (1.2 g per kg of goal weight)`} variant="ghost" onPress={() => updateProfile({ proteinTarget: suggested })} />
      )}
    </Card>
  );
}

function MedicationCard({ profile }: { profile: Profile }) {
  const C = useColors();
  const s = useStyles();
  const { updateProfile } = useStore();
  const t = today();
  const [dateDraft, setDateDraft] = useState<string | null>(null);
  const [dateError, setDateError] = useState(false);

  function setStatus(status: GlpStatus) {
    updateProfile(status === 'stopped' && !profile.lastDoseDate ? { status, lastDoseDate: t } : { status });
  }
  function commitDate() {
    if (dateDraft == null) return;
    const d = parseDateInput(dateDraft, t);
    if (!d) return setDateError(true);
    updateProfile({ lastDoseDate: d });
    setDateDraft(null);
    setDateError(false);
  }

  return (
    <Card style={{ gap: 12 }}>
      <H2>GLP-1 medication</H2>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {STATUS.map((o) => (
          <Chip key={o.v} label={o.label} selected={profile.status === o.v} onPress={() => setStatus(o.v)} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {MEDS.map((m) => (
          <Chip key={m} label={MEDICATION_LABEL[m]} selected={profile.medication === m} onPress={() => updateProfile({ medication: m })} />
        ))}
      </View>
      {profile.status === 'stopped' && (
        <View style={{ gap: 8 }}>
          <Text style={s.label}>Last dose</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {DOSE_AGO.map((o) => {
              const d = addDays(t, -o.days);
              return <Chip key={o.label} label={o.label} selected={profile.lastDoseDate === d} onPress={() => updateProfile({ lastDoseDate: d })} />;
            })}
          </View>
          <TextInput
            value={dateDraft ?? profile.lastDoseDate ?? ''}
            onChangeText={(v) => {
              setDateDraft(v);
              setDateError(false);
            }}
            onBlur={commitDate}
            onSubmitEditing={commitDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={C.muted}
            autoCapitalize="none"
            style={[s.input, dateError && { borderColor: C.warn }]}
            accessibilityLabel="Last dose date"
          />
          {dateError ? (
            <Text style={{ color: C.warn, fontSize: 13 }}>Use the format 2026-10-31, not in the future.</Text>
          ) : (
            profile.lastDoseDate && (
              <Muted style={{ fontSize: 13 }}>{parseISODate(profile.lastDoseDate).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</Muted>
            )
          )}
        </View>
      )}
    </Card>
  );
}

function DeleteCard() {
  const { resetAll } = useStore();
  const [confirm, setConfirm] = useState(false);
  return (
    <Card style={{ gap: 8 }}>
      <H2>Delete data</H2>
      <Muted>Removes your profile, check-ins, workouts and settings from this phone. This can’t be undone — save a backup first if you might want it back.</Muted>
      <Button label={confirm ? 'Tap again to delete everything' : 'Delete all data'} variant="ghost" onPress={() => (confirm ? resetAll() : setConfirm(true))} />
    </Card>
  );
}
