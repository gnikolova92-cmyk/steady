import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, Switch, Text, View, useWindowDimensions } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { SafeAreaView } from 'react-native-safe-area-context';

import { today } from '@/lib/dates.ts';
import { weeklyRecap } from '@/lib/recap.ts';
import { useStore } from '@/state/store';
import { Button, H1, Muted, SheetHandle, useStyles } from '@/ui/components';
import { CARD_H, CARD_W, RecapShareCard } from '@/ui/RecapShareCard';
import { PAD, useColors } from '@/ui/theme';

const canShare = Platform.OS === 'ios' || Platform.OS === 'android';

export default function RecapScreen() {
  const C = useColors();
  const s = useStyles();
  const { profile, checkInList, workoutLog } = useStore();
  const [showChange, setShowChange] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const card = useRef<ComponentRef<typeof View>>(null);
  const { width } = useWindowDimensions();
  const recap = useMemo(() => (profile ? weeklyRecap(profile, checkInList, workoutLog, today()) : null), [profile, checkInList, workoutLog]);
  if (!profile) return null;

  const scale = Math.min(1, (width - PAD * 2) / CARD_W);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  async function share() {
    if (!card.current) return;
    setBusy(true);
    setError(null);
    try {
      // 1080 × 1920: story size for Instagram and TikTok.
      const uri = await captureRef(card, { format: 'png', quality: 1, width: 1080, height: 1920, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share your week' });
    } catch {
      setError('Couldn’t create the image. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <SheetHandle />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAD, paddingTop: 4 }}>
        <H1>Your week</H1>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={12}>
          <Text style={{ fontSize: 22, color: C.muted }}>✕</Text>
        </Pressable>
      </View>
      {!recap ? (
        <View style={{ padding: PAD, gap: 12 }}>
          <Muted>Your first weekly recap appears after a week with check-ins. Recaps cover Monday to Sunday.</Muted>
          <Button label="Back to Today" variant="ghost" onPress={close} />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ padding: PAD, gap: 16, alignItems: 'center' }}>
            <View style={{ width: CARD_W * scale, height: CARD_H * scale }}>
              <View style={{ transform: [{ scale }], transformOrigin: 'top left' }}>
                <RecapShareCard cardRef={card} recap={recap} unit={profile.unit} showChange={showChange} />
              </View>
            </View>
            <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Show weight change</Text>
                <Muted style={{ fontSize: 13 }}>Off by default — the card never shows your weight itself.</Muted>
              </View>
              <Switch
                accessibilityLabel="Show weight change"
                value={showChange}
                onValueChange={setShowChange}
                disabled={recap.change == null}
                trackColor={{ true: C.brand, false: C.line }}
                thumbColor="#fff"
              />
            </View>
          </ScrollView>
          <View style={{ padding: PAD, gap: 6 }}>
            {canShare ? (
              <Button label={busy ? 'Creating image…' : 'Share'} onPress={share} disabled={busy} />
            ) : (
              <Muted style={{ textAlign: 'center' }}>Sharing the image works in the phone app.</Muted>
            )}
            {error && <Text style={{ color: C.warn, textAlign: 'center' }}>{error}</Text>}
            <Button label="Back to Today" variant="ghost" onPress={close} />
          </View>
        </>
      )}
    </SafeAreaView>
  );
}
