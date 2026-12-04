import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { tap } from '@/state/feedback';
import { DARK, LIGHT, PAD, R, type Palette, useColors } from './theme';

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const s = useStyles();
  return <View style={[s.card, style]}>{children}</View>;
}

/** Grab bar at the top of a pop-up sheet: hints it can be swiped down to close. */
export function SheetHandle() {
  const C = useColors();
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.line, marginTop: 8, marginBottom: 4 }} />;
}

export function H1({ children }: { children: ReactNode }) {
  const s = useStyles();
  return <Text style={s.h1}>{children}</Text>;
}

export function H2({ children }: { children: ReactNode }) {
  const s = useStyles();
  return <Text style={s.h2}>{children}</Text>;
}

export function Muted({ children, style }: { children: ReactNode; style?: object }) {
  const s = useStyles();
  return <Text style={[s.muted, style]}>{children}</Text>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost';
  disabled?: boolean;
}) {
  const C = useColors();
  const s = useStyles();
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.btn,
        primary ? s.btnPrimary : s.btnGhost,
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.8 },
      ]}>
      <Text style={[s.btnText, !primary && { color: C.brand }]}>{label}</Text>
    </Pressable>
  );
}

/** Selectable pill. `multi` shows a checkbox and reads as a checkbox to VoiceOver. */
export function Chip({ label, selected, onPress, multi }: { label: string; selected: boolean; onPress: () => void; multi?: boolean }) {
  const C = useColors();
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole={multi ? 'checkbox' : 'button'}
      accessibilityState={multi ? { checked: selected } : { selected }}
      aria-checked={multi ? selected : undefined}
      aria-pressed={multi ? undefined : selected}
      onPress={() => {
        tap();
        onPress();
      }}
      style={[s.chip, selected && s.chipOn, multi && { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }]}>
      <Text style={[s.chipText, selected && { color: C.onBrand }, multi && { flex: 1 }]}>{label}</Text>
      {multi && (
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 7,
            borderWidth: 2,
            borderColor: selected ? C.onBrand : C.muted,
            backgroundColor: selected ? C.onBrand : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {selected && <Text style={{ color: C.brand, fontWeight: '900', fontSize: 14, lineHeight: 16 }}>✓</Text>}
        </View>
      )}
    </Pressable>
  );
}

/** 1–5 rating row with labelled ends. */
export function Scale({
  label,
  value,
  onChange,
  low,
  high,
}: {
  label: string;
  value: number | null;
  onChange: (v: number) => void;
  low: string;
  high: string;
}) {
  const C = useColors();
  const s = useStyles();
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={`${label} ${n}`}
            accessibilityState={{ selected: value === n }}
            aria-pressed={value === n}
            onPress={() => {
              tap();
              onChange(n);
            }}
            style={[s.dot, value === n && s.dotOn]}>
            <Text maxFontSizeMultiplier={1.4} style={[s.dotText, value === n && { color: C.onBrand }]}>
              {n}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Muted style={{ fontSize: 12 }}>{low}</Muted>
        <Muted style={{ fontSize: 12 }}>{high}</Muted>
      </View>
    </View>
  );
}

export function Locked({ title, body, onUnlock }: { title: string; body: string; onUnlock: () => void }) {
  const C = useColors();
  const s = useStyles();
  return (
    <Card style={{ backgroundColor: C.brandSoft, gap: 8 }}>
      <Text style={s.h2}>🔒 {title}</Text>
      <Muted>{body}</Muted>
      <Button label="Unlock with Steady+" onPress={onUnlock} />
    </Card>
  );
}

function makeStyles(C: Palette) {
  return StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R, padding: PAD, borderWidth: 1, borderColor: C.line },
  h1: { fontSize: 28, fontWeight: '700', color: C.ink, letterSpacing: -0.5 },
  h2: { fontSize: 18, fontWeight: '700', color: C.ink },
  muted: { fontSize: 15, color: C.muted, lineHeight: 21 },
  label: { fontSize: 15, fontWeight: '600', color: C.ink },
  btn: { borderRadius: 999, paddingVertical: 15, paddingHorizontal: 20, alignItems: 'center' },
  btnPrimary: { backgroundColor: C.brand },
  btnGhost: { backgroundColor: 'transparent' },
  btnText: { color: C.onBrand, fontSize: 17, fontWeight: '700' },
  chip: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.card,
  },
  chipOn: { backgroundColor: C.brand, borderColor: C.brand },
  chipText: { fontSize: 16, color: C.ink, fontWeight: '500' },
  dot: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.card,
  },
  dotOn: { backgroundColor: C.brand, borderColor: C.brand },
  dotText: { fontSize: 16, fontWeight: '600', color: C.ink },
  input: {
    minWidth: 0,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    backgroundColor: C.card,
    color: C.ink,
  },
});
}

const STYLES = { light: makeStyles(LIGHT), dark: makeStyles(DARK) };

/** Shared text, card, button and input styles for the current appearance. */
export function useStyles() {
  return useColors() === DARK ? STYLES.dark : STYLES.light;
}
