import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';

import { addDays, daysBetween } from '@/lib/dates.ts';
import { keepZone } from '@/lib/insights.ts';
import type { CheckIn } from '@/lib/types.ts';
import { useColors } from './theme';

const H = 200;
const PAD_L = 36;
const PAD_R = 8;
const PAD_Y = 14;

/** Weight line over a shaded keep-zone band for the last `days` days. */
export function KeepZoneChart({
  checkIns,
  goalWeight,
  endDate,
  days,
}: {
  checkIns: CheckIn[];
  goalWeight: number;
  endDate: string;
  days: number;
}) {
  const C = useColors();
  const [w, setW] = useState(0);
  const start = addDays(endDate, -(days - 1));
  const pts = checkIns.filter((c) => c.weight != null && c.date >= start && c.date <= endDate);
  const zone = keepZone(goalWeight);

  if (pts.length === 0) {
    return (
      <View style={{ height: 120, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: C.muted }}>Log your weight to see your keep zone.</Text>
      </View>
    );
  }

  const ws = pts.map((p) => p.weight as number);
  const min = Math.min(zone.low, ...ws) - 1;
  const max = Math.max(zone.high, ...ws) + 1;
  const plotW = Math.max(0, w - PAD_L - PAD_R);
  const x = (date: string) => PAD_L + (days <= 1 ? 0 : (daysBetween(start, date) / (days - 1)) * plotW);
  const y = (v: number) => PAD_Y + (1 - (v - min) / (max - min)) * (H - PAD_Y * 2);
  const ticks = [zone.high, goalWeight, zone.low];

  const fewPoints = pts.length < 3;

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityRole="image" accessibilityLabel="Weight trend chart with keep zone">
      {w > 0 && (
        <Svg width={w} height={H}>
          <Rect x={PAD_L} y={y(zone.high)} width={plotW} height={y(zone.low) - y(zone.high)} fill={C.zone} rx={6} />
          {ticks.map((t) => (
            <SvgText key={t} x={PAD_L - 6} y={y(t) + 4} fontSize={11} fill={C.muted} textAnchor="end">
              {t}
            </SvgText>
          ))}
          <Line x1={PAD_L} x2={PAD_L + plotW} y1={y(goalWeight)} y2={y(goalWeight)} stroke={C.brand} strokeDasharray="4 4" strokeWidth={1} opacity={0.5} />
          {pts.length > 1 && (
            <Polyline
              points={pts.map((p) => `${x(p.date)},${y(p.weight as number)}`).join(' ')}
              fill="none"
              stroke={C.ink}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
          )}
          {pts.map((p) => {
            const v = p.weight as number;
            const out = v > zone.high || v < zone.low;
            return <Circle key={p.date} cx={x(p.date)} cy={y(v)} r={4} fill={out ? C.warn : C.brand} />;
          })}
        </Svg>
      )}
      {fewPoints && (
        <Text style={{ color: C.muted, fontSize: 13, textAlign: 'center' }}>Your trend line appears after a few weigh-ins.</Text>
      )}
    </View>
  );
}
