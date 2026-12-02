import type { ComponentRef, Ref } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { changeText, type WeeklyRecap } from '@/lib/recap.ts';

export const CARD_W = 360;
export const CARD_H = 640;

/**
 * The image people share (9:16, story-sized). Fixed brand colors in both
 * light and dark mode, since it leaves the app. No weight unless `showChange`.
 */
export function RecapShareCard({
  recap,
  unit,
  showChange,
  cardRef,
}: {
  recap: WeeklyRecap;
  unit: string;
  showChange: boolean;
  cardRef?: Ref<ComponentRef<typeof View>>;
}) {
  const change = showChange ? changeText(recap.change, unit) : null;
  return (
    <View ref={cardRef} collapsable={false} style={{ width: CARD_W, height: CARD_H, overflow: 'hidden', borderRadius: 24 }}>
      <Svg width={CARD_W} height={CARD_H} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#3D8A6E" />
            <Stop offset="1" stopColor="#22574A" />
          </LinearGradient>
        </Defs>
        <Rect width={CARD_W} height={CARD_H} fill="url(#bg)" />
        {/* The Steady mark, large and faint, as texture */}
        <Rect x={40} y={456} width={280} height={60} rx={30} fill="#F6F4EF" fillOpacity={0.12} />
        <Path d="M 60 410 C 104 410, 118 486, 164 486 L 284 486" fill="none" stroke="#FFFFFF" strokeOpacity={0.18} strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={304} cy={486} r={20} fill="#E9B949" fillOpacity={0.5} />
      </Svg>
      <View style={{ flex: 1, padding: 32, gap: 36 }}>
        <View style={{ gap: 10 }}>
          <Text style={{ color: '#CFE6DA', fontSize: 16, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' }}>{recap.title}</Text>
          <Text style={{ color: '#FFFFFF', fontSize: 40, fontWeight: '800', lineHeight: 44, letterSpacing: -0.8 }}>{recap.headline}</Text>
          {change && <Text style={{ color: '#E9B949', fontSize: 20, fontWeight: '700' }}>{change}</Text>}
        </View>
        <View style={{ gap: 12 }}>
          {recap.highlights.map((h) => (
            <View key={h} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#E9B949' }} />
              <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '600' }}>{h}</Text>
            </View>
          ))}
        </View>
        <View style={{ flex: 1 }} />
        <Text style={{ color: '#CFE6DA', fontSize: 14, fontWeight: '600' }}>Steady · keep the weight you worked for</Text>
      </View>
    </View>
  );
}
