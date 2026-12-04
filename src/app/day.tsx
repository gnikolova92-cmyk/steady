import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { parseProteinInput, parseWeightInput } from '@/lib/backup.ts';
import { addDays, parseISODate, today } from '@/lib/dates.ts';
import { emptyCheckIn, useStore } from '@/state/store';
import { Button, Card, H1, H2, Locked, Muted, Scale, SheetHandle, useStyles } from '@/ui/components';
import { PAD, useColors } from '@/ui/theme';

/** Free users can edit the same 7 days they can see in History. */
const FREE_EDIT_DAYS = 7;

export default function EditDay() {
  const C = useColors();
  const s = useStyles();
  const { date: param } = useLocalSearchParams<{ date: string }>();
  const { profile, checkIns, premium, updateCheckIn, deleteCheckIn } = useStore();
  const date = String(param ?? '');
  const c = checkIns[date] ?? emptyCheckIn(date);
  const [weight, setWeight] = useState<string | null>(null);
  const [protein, setProtein] = useState<string | null>(null);
  const [weightError, setWeightError] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!profile) return null;
  const t = today();

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/progress');
  }

  const header = (
    <>
      <SheetHandle />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAD, paddingTop: 4 }}>
      <H1>{date === t ? 'Today' : parseISODate(date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</H1>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={12}>
        <Text style={{ fontSize: 22, color: C.muted }}>✕</Text>
      </Pressable>
      </View>
    </>
  );

  const invalid = !/^\d{4}-\d{2}-\d{2}$/.test(date) || date > t;
  const tooOld = !premium && date < addDays(t, -(FREE_EDIT_DAYS - 1));

  if (invalid || tooOld) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
        {header}
        <View style={{ padding: PAD, gap: 12 }}>
          {invalid ? (
            <Muted>You can only edit days up to today.</Muted>
          ) : (
            <Locked title="Edit older days" body="Free lets you edit the last 7 days. Steady+ keeps and edits your full history." onUnlock={() => router.replace('/paywall')} />
          )}
          <Button label="Back" variant="ghost" onPress={close} />
        </View>
      </SafeAreaView>
    );
  }

  /** Returns false when the typed weight is invalid (the field stays open with an error). */
  function saveWeight(): boolean {
    if (weight == null) return true;
    if (weight.trim() === '') {
      updateCheckIn(date, { weight: null });
      setWeight(null);
      setWeightError(false);
      return true;
    }
    const n = parseWeightInput(weight);
    if (n == null) {
      setWeightError(true);
      return false;
    }
    updateCheckIn(date, { weight: n });
    setWeight(null);
    setWeightError(false);
    return true;
  }

  function saveProtein(text: string | null = protein) {
    if (text == null) return;
    const n = parseProteinInput(text.trim() === '' ? '0' : text);
    if (n != null) updateCheckIn(date, { protein: n });
    setProtein(null);
  }

  function stepProtein(delta: number) {
    updateCheckIn(date, { protein: Math.max(0, c.protein + delta) });
    setProtein(null);
  }

  // Tapping a selected rating again clears it.
  const toggle = (key: 'appetite' | 'foodNoise' | 'mood') => (v: number) => updateCheckIn(date, { [key]: c[key] === v ? null : v });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      {header}
      <ScrollView contentContainerStyle={{ padding: PAD, gap: 14 }} keyboardShouldPersistTaps="handled">
        <Muted>Changes save as you go. Tap a selected rating again to clear it.</Muted>

        <Card style={{ gap: 16 }}>
          <View style={{ gap: 6 }}>
            <Text style={s.label}>Weight ({profile.unit})</Text>
            <TextInput
              value={weight ?? c.weight?.toString() ?? ''}
              onChangeText={(v) => {
                setWeight(v);
                setWeightError(false);
              }}
              onBlur={saveWeight}
              onSubmitEditing={saveWeight}
              keyboardType="decimal-pad"
              returnKeyType="done"
              placeholder="Not logged"
              placeholderTextColor={C.muted}
              style={[s.input, { minWidth: 0 }, weightError && { borderColor: C.warn }]}
              accessibilityLabel="Weight"
            />
            {weightError && <Text style={{ color: C.warn, fontSize: 14 }}>Enter a weight like 79.5</Text>}
            {!weightError && c.weightFromHealth && weight == null && (
              <Muted style={{ fontSize: 13 }}>From Apple Health. Type a weight to replace it for this day.</Muted>
            )}
          </View>
          <Scale label="Appetite" value={c.appetite} onChange={toggle('appetite')} low="Barely hungry" high="Very hungry" />
          <Scale label="Food noise" value={c.foodNoise} onChange={toggle('foodNoise')} low="Quiet" high="Loud" />
          <Scale label="Mood" value={c.mood} onChange={toggle('mood')} low="Low" high="Great" />
        </Card>

        <Card style={{ gap: 10 }}>
          <H2>Protein</H2>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <StepButton label="−10" onPress={() => stepProtein(-10)} />
            <TextInput
              value={protein ?? String(c.protein)}
              onChangeText={setProtein}
              onBlur={() => saveProtein()}
              onSubmitEditing={() => saveProtein()}
              keyboardType="number-pad"
              returnKeyType="done"
              style={[s.input, { flex: 1, minWidth: 0, textAlign: 'center' }]}
              accessibilityLabel="Protein in grams"
            />
            <Text style={s.label}>g</Text>
            <StepButton label="+10" onPress={() => stepProtein(10)} />
          </View>
        </Card>

        <Button
          label={confirmClear ? 'Tap again to clear this day' : 'Clear this day'}
          variant="ghost"
          onPress={() => {
            if (!confirmClear) return setConfirmClear(true);
            deleteCheckIn(date);
            close();
          }}
        />
      </ScrollView>
      <View style={{ padding: PAD }}>
        <Button
          label="Done"
          onPress={() => {
            const ok = saveWeight();
            saveProtein();
            if (ok) close();
          }}
        />
      </View>
    </SafeAreaView>
  );
}

function StepButton({ label, onPress }: { label: string; onPress: () => void }) {
  const C = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} grams`}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 56,
        height: 48,
        borderRadius: 12,
        backgroundColor: C.brandSoft,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.7 : 1,
      })}>
      <Text maxFontSizeMultiplier={1.3} style={{ color: C.brand, fontWeight: '800', fontSize: 16 }}>
        {label}
      </Text>
    </Pressable>
  );
}
