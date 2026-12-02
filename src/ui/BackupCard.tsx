import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { backupFileName, makeBackup, parseBackup, type ParseResult } from '@/lib/backup.ts';
import { copyText, fileBackupSupported, pickBackupFile, shareBackupFile } from '@/state/backupIO';
import { useStore } from '@/state/store';
import { Button, Card, H2, Muted, useStyles } from './components';
import { useColors } from './theme';

/** Save / restore backups. `restoreOnly` is used on the first onboarding screen (new phone). */
export function BackupCard({ restoreOnly = false }: { restoreOnly?: boolean }) {
  const C = useColors();
  const s = useStyles();
  const store = useStore();
  const [message, setMessage] = useState<string | null>(null);
  const [exported, setExported] = useState<string | null>(null);
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState('');
  const [pending, setPending] = useState<ParseResult | null>(null);
  const [confirm, setConfirm] = useState(false);

  async function exportData() {
    setMessage(null);
    const now = new Date();
    const json = makeBackup(store.backupData(), now);
    if (fileBackupSupported) {
      try {
        await shareBackupFile(backupFileName(now), json);
      } catch {
        setMessage('Couldn’t create the backup file. Please try again.');
      }
      return;
    }
    const ok = await copyText(json);
    setExported(ok ? null : json);
    setMessage(ok ? 'Backup copied. Paste it into a note or email to keep it safe.' : 'Copy the text below and keep it somewhere safe.');
  }

  async function chooseFile() {
    setMessage(null);
    if (!fileBackupSupported) return setPasting(true);
    try {
      const text = await pickBackupFile();
      if (text != null) review(text);
    } catch {
      setMessage('Couldn’t open that file.');
    }
  }

  function review(text: string) {
    setConfirm(false);
    setPending(parseBackup(text));
  }

  function restore() {
    if (!pending?.ok) return;
    if (!confirm) return setConfirm(true);
    store.restore(pending.data);
    setPending(null);
    setPasting(false);
    setPasted('');
    setConfirm(false);
    setMessage('Backup restored.');
  }

  return (
    <Card style={{ gap: 10 }}>
      <H2>{restoreOnly ? 'Restore from a backup' : 'Backup'}</H2>
      {restoreOnly ? (
        <Muted>Pick the Steady backup file you saved from your old phone.</Muted>
      ) : (
        <Muted>Your data lives only on this phone. Save a backup to Files, iCloud Drive or email so a lost or new phone doesn’t mean starting over.</Muted>
      )}
      {!restoreOnly && <Button label={fileBackupSupported ? 'Save a backup' : 'Copy backup'} onPress={exportData} />}
      <Button label={restoreOnly ? 'Choose backup' : 'Restore from a backup'} variant={restoreOnly ? 'primary' : 'ghost'} onPress={chooseFile} />
      {message && <Text style={{ color: C.brand, fontSize: 14, fontWeight: '600' }}>{message}</Text>}
      {exported && <TextInput value={exported} multiline editable={false} selectTextOnFocus style={[s.input, { fontSize: 12, maxHeight: 120 }]} />}
      {pasting && !pending && (
        <View style={{ gap: 8 }}>
          <TextInput
            value={pasted}
            onChangeText={setPasted}
            multiline
            placeholder="Paste your backup here"
            placeholderTextColor={C.muted}
            style={[s.input, { fontSize: 13, minHeight: 90 }]}
            accessibilityLabel="Backup text"
          />
          <Button label="Check backup" onPress={() => review(pasted)} disabled={!pasted.trim()} />
        </View>
      )}
      {pending && !pending.ok && (
        <View style={{ gap: 6 }}>
          <Text style={{ color: C.warn, fontSize: 14 }}>{pending.error}</Text>
          <Button label="Cancel" variant="ghost" onPress={() => setPending(null)} />
        </View>
      )}
      {pending?.ok && (
        <View style={{ gap: 8, backgroundColor: C.brandSoft, borderRadius: 12, padding: 12 }}>
          <Text style={s.label}>
            Backup{pending.summary.exportedAt ? ` from ${new Date(pending.summary.exportedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}` : ''}
          </Text>
          <Muted style={{ color: C.ink }}>
            {pending.summary.days} days of check-ins · {pending.summary.workouts} workouts · {pending.summary.taperSteps} dose steps
            {pending.summary.skipped ? ` · ${pending.summary.skipped} damaged entries left out` : ''}
          </Muted>
          <Muted style={{ fontSize: 13 }}>Restoring replaces everything currently in the app.</Muted>
          <Button label={confirm ? 'Tap again to replace my data' : 'Restore this backup'} onPress={restore} />
          <Button label="Cancel" variant="ghost" onPress={() => setPending(null)} />
        </View>
      )}
    </Card>
  );
}
