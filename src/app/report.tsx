import * as Print from 'expo-print';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { parseISODate, today } from '@/lib/dates.ts';
import { buildReport, delta } from '@/lib/report.ts';
import { reportHtml } from '@/lib/reportHtml.ts';
import { useStore } from '@/state/store';
import { Button, Card, H1, H2, Locked, Muted, SheetHandle, useStyles } from '@/ui/components';
import { PAD, useColors } from '@/ui/theme';

const short = (d: string) => parseISODate(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const n = (v: number | null, suffix = '') => (v == null ? '—' : `${v}${suffix}`);
const canExport = Platform.OS === 'ios' || Platform.OS === 'android';

export default function DoctorReport() {
  const C = useColors();
  const s = useStyles();
  const { profile, checkInList, taper, premium, workoutLog, health } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const report = useMemo(
    () => (profile ? buildReport(profile, checkInList, taper, today(), 12, workoutLog.map((w) => w.date), health) : null),
    [profile, checkInList, taper, workoutLog, health],
  );
  if (!profile || !report) return null;

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  async function share() {
    setBusy(true);
    setError(null);
    try {
      const { uri } = await Print.printToFileAsync({ html: reportHtml(report!) });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Share report' });
      } else {
        await Print.printAsync({ uri });
      }
    } catch {
      setError('Couldn’t create the PDF. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const u = report.unit;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <SheetHandle />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAD, paddingTop: 4 }}>
        <H1>Doctor report</H1>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={12}>
          <Text style={{ fontSize: 22, color: C.muted }}>✕</Text>
        </Pressable>
      </View>

      {!premium ? (
        <View style={{ padding: PAD }}>
          <Locked
            title="Doctor report"
            body="A PDF summary of your weight trend, appetite, protein and every dose change — ready to share before your appointment."
            onUnlock={() => router.push('/paywall')}
          />
          <Button label="Close" variant="ghost" onPress={close} />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ padding: PAD, gap: 12 }}>
            <Muted>
              Last {report.weeks.length || 0} weeks · {short(report.from)} – {short(report.to)}. This is what goes into the PDF.
            </Muted>

            <Card style={{ gap: 8 }}>
              <H2>Overview</H2>
              <Row k="Medication" v={`${report.medication} — ${report.status}${report.daysOff != null ? `, ${report.daysOff} days off` : ''}`} />
              <Row k="Before GLP-1" v={`${report.startWeight} ${u}`} />
              <Row k="Latest" v={`${report.latestWeight} ${u} (${report.totalChange > 0 ? '+' : ''}${report.totalChange} ${u})`} />
              <Row k="Keep zone" v={`${report.keepZone.low}–${report.keepZone.high} ${u}`} />
              <Row k="Strength" v={`${report.strengthSessions} sessions`} />
              {report.avgSteps != null && <Row k="Steps" v={`${report.avgSteps.toLocaleString()} a day`} />}
              {report.avgSleepHours != null && <Row k="Sleep" v={`${report.avgSleepHours} h a night`} />}
            </Card>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Tile value={n(report.inZonePct, '%')} label={`of ${report.weighIns} weigh-ins in keep zone`} />
              <Tile value={`${report.proteinDaysHit}/${report.proteinDaysLogged}`} label={`days at ${report.proteinTarget} g protein`} />
            </View>

            <Card style={{ gap: 8 }}>
              <H2>Weekly averages</H2>
              <TableRow head cells={['Week', `Weight`, 'Appetite', 'Noise']} />
              {report.weeks.length === 0 && <Muted>No check-ins yet. Log a few days to fill the report.</Muted>}
              {report.weeks.map((w) => (
                <TableRow key={w.start} cells={[short(w.end), n(w.weight), n(w.appetite), n(w.foodNoise)]} />
              ))}
            </Card>

            {report.taper.length > 0 && (
              <Card style={{ gap: 8 }}>
                <H2>Dose changes</H2>
                <Muted style={{ fontSize: 13 }}>14 days before → after each change</Muted>
                {report.taper.map((t) => (
                  <View key={t.step.id} style={{ gap: 2, paddingVertical: 4 }}>
                    <Text style={s.label}>
                      {short(t.step.date)} · {t.step.dose}
                    </Text>
                    <Muted style={{ fontSize: 14 }}>
                      Weight {n(t.before.weight)} → {n(t.after.weight)} {delta(t.before.weight, t.after.weight) ?? ''} · Appetite {n(t.before.appetite)} →{' '}
                      {n(t.after.appetite)}
                    </Muted>
                  </View>
                ))}
              </Card>
            )}

            <Muted style={{ fontSize: 12 }}>Self-reported data for discussion with your clinician. Not a medical record.</Muted>
          </ScrollView>

          <View style={{ padding: PAD, gap: 6 }}>
            {canExport ? (
              <Button label={busy ? 'Creating PDF…' : 'Share PDF'} onPress={share} disabled={busy} />
            ) : (
              <Muted style={{ textAlign: 'center' }}>PDF export and sharing work in the phone app.</Muted>
            )}
            {error && <Text style={{ color: C.warn, textAlign: 'center' }}>{error}</Text>}
            <Button label="Close" variant="ghost" onPress={close} />
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Text style={{ color: C.muted, width: 104, fontSize: 15 }}>{k}</Text>
      <Text style={{ color: C.ink, flex: 1, fontSize: 15 }}>{v}</Text>
    </View>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  const C = useColors();
  return (
    <Card style={{ flex: 1, gap: 2 }}>
      <Text style={{ fontSize: 22, fontWeight: '800', color: C.ink }}>{value}</Text>
      <Muted style={{ fontSize: 13 }}>{label}</Muted>
    </Card>
  );
}

function TableRow({ cells, head }: { cells: string[]; head?: boolean }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 6 }}>
      {cells.map((c, i) => (
        <Text
          key={i}
          style={{
            flex: i === 0 ? 1.3 : 1,
            textAlign: i === 0 ? 'left' : 'right',
            color: head ? C.muted : C.ink,
            fontWeight: head ? '600' : '400',
            fontSize: 14,
            fontVariant: ['tabular-nums'],
          }}>
          {c}
        </Text>
      ))}
    </View>
  );
}
