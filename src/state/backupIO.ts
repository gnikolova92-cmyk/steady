import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/** Saving and opening backup files needs the phone app; the web preview uses copy/paste instead. */
export const fileBackupSupported = Platform.OS === 'ios' || Platform.OS === 'android';

/** Writes the backup to a temporary file and opens the share sheet (Save to Files, iCloud Drive, email…). */
export async function shareBackupFile(fileName: string, json: string): Promise<void> {
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  file.write(json);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save your Steady backup' });
}

/** Lets the user pick a backup file. Returns its text, or null if they cancelled. */
export async function pickBackupFile(): Promise<string | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', 'public.json'] });
  if (picked.canceled) return null;
  return picked.result.text();
}

/** Web preview: copy to the clipboard from a click. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await globalThis.navigator?.clipboard?.writeText(text);
    return true;
  } catch {
    return false;
  }
}
