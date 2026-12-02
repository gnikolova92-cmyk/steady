import { useState } from 'react';
import { Switch, Text, View } from 'react-native';

import { formatTime, type ReminderSettings as Settings } from '@/lib/reminders.ts';
import { ensurePermission, notificationsSupported } from '@/state/notifications';
import { useStore } from '@/state/store';
import { Chip, Muted, useStyles } from './components';
import { useColors } from './theme';

const TIMES: [number, number][] = [
  [7, 0],
  [8, 0],
  [9, 0],
  [12, 30],
  [18, 0],
  [21, 0],
];

/** Hook shared by the settings card and the Today opt-in card. */
export function useReminderToggle() {
  const { reminders, setReminders } = useStore();
  const [denied, setDenied] = useState(false);

  async function apply(patch: Partial<Settings>) {
    const turningOn = Object.entries(patch).some(([k, v]) => ['daily', 'weeklyPlan', 'streakSaver'].includes(k) && v === true);
    if (turningOn && notificationsSupported) {
      const ok = await ensurePermission();
      if (!ok) {
        setDenied(true);
        setReminders({ asked: true });
        return;
      }
    }
    setDenied(false);
    setReminders({ ...patch, asked: true });
  }

  return { reminders, apply, denied };
}

export function DeniedNote() {
  const C = useColors();
  return (
    <Text style={{ color: C.warn, fontSize: 14, lineHeight: 20 }}>
      Notifications are turned off for Steady. Turn them on in Settings → Notifications → Steady, then try again.
    </Text>
  );
}

export function ReminderSettings() {
  const { reminders, apply, denied } = useReminderToggle();

  return (
    <View style={{ gap: 14 }}>
      <Toggle
        label="Daily check-in"
        hint={reminders.daily ? `Every day at ${formatTime(reminders.hour, reminders.minute)}` : 'A gentle nudge once a day'}
        value={reminders.daily}
        onChange={(v) => apply({ daily: v })}
      />
      {reminders.daily && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {TIMES.map(([h, m]) => (
            <Chip key={`${h}:${m}`} label={formatTime(h, m)} selected={reminders.hour === h && reminders.minute === m} onPress={() => apply({ hour: h, minute: m })} />
          ))}
        </View>
      )}
      <Toggle label="Monday plan" hint="Your Keep Plan for the week, Mondays at 9:00 am" value={reminders.weeklyPlan} onChange={(v) => apply({ weeklyPlan: v })} />
      <Toggle
        label="Evening nudge"
        hint="8:00 pm, only on days you haven’t checked in"
        value={reminders.streakSaver}
        onChange={(v) => apply({ streakSaver: v })}
      />
      {denied && <DeniedNote />}
      {!notificationsSupported && <Muted style={{ fontSize: 13 }}>Your choices are saved. Notifications are delivered by the phone app.</Muted>}
    </View>
  );
}

function Toggle({ label, hint, value, onChange }: { label: string; hint: string; value: boolean; onChange: (v: boolean) => void }) {
  const C = useColors();
  const s = useStyles();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={s.label}>{label}</Text>
        <Muted style={{ fontSize: 13 }}>{hint}</Muted>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: C.brand, false: C.line }}
        thumbColor="#fff"
        {...({ activeThumbColor: '#fff' } as object)}
      />
    </View>
  );
}
