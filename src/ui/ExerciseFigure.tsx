import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect } from 'react-native-svg';

import type { Exercise, Pose, Pt } from '@/lib/workouts.ts';
import { useColors } from './theme';

/**
 * Stick figure for an exercise. When `animate` is on it alternates between the
 * start and end pose, so people can see the movement without video.
 */
export function ExerciseFigure({ ex, size = 140, animate = true }: { ex: Exercise; size?: number; animate?: boolean }) {
  const C = useColors();
  const [frame, setFrame] = useState(0);
  const moves = ex.poses[0] !== ex.poses[1] && JSON.stringify(ex.poses[0]) !== JSON.stringify(ex.poses[1]);

  useEffect(() => {
    if (!animate || !moves) return;
    const t = setInterval(() => setFrame((f) => 1 - f), 1400);
    return () => clearInterval(t);
  }, [animate, moves]);

  const p = ex.poses[animate && moves ? frame : 0];

  return (
    <View accessibilityRole="image" accessibilityLabel={`${ex.name} demonstration`} style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Props props={ex.props} pose={p} />
        <Line x1={0} y1={92} x2={100} y2={92} stroke={C.line} strokeWidth={1.5} />
        <Limbs p={p} side="B" />
        <Line x1={p.neck[0]} y1={p.neck[1]} x2={p.hip[0]} y2={p.hip[1]} stroke={C.ink} strokeWidth={4.5} strokeLinecap="round" />
        <Limbs p={p} side="A" />
        <Circle cx={p.head[0]} cy={p.head[1]} r={6} fill={C.ink} />
      </Svg>
    </View>
  );
}

function Limbs({ p, side }: { p: Pose; side: 'A' | 'B' }) {
  const C = useColors();
  const color = side === 'A' ? C.ink : C.limbBack;
  const arm: Pt[] = side === 'A' ? [p.neck, p.elbowA, p.handA] : [p.neck, p.elbowB, p.handB];
  const leg: Pt[] = side === 'A' ? [p.hip, p.kneeA, p.footA] : [p.hip, p.kneeB, p.footB];
  const pts = (xs: Pt[]) => xs.map(([x, y]) => `${x},${y}`).join(' ');
  return (
    <>
      <Polyline points={pts(leg)} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      <Polyline points={pts(arm)} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function Props({ props, pose }: { props: Exercise['props']; pose: Pose }) {
  const C = useColors();
  return (
    <>
      {props.includes('mat') && <Rect x={4} y={90} width={92} height={2.5} rx={1} fill={C.brandSoft} />}
      {props.includes('wall') && <Rect x={88} y={4} width={4} height={88} fill={C.line} />}
      {props.includes('step') && <Rect x={54} y={84} width={30} height={8} rx={1.5} fill={C.line} />}
      {props.includes('chair') && (
        <>
          <Line x1={22} y1={64} x2={44} y2={64} stroke={C.muted} strokeWidth={3} strokeLinecap="round" />
          <Line x1={22} y1={64} x2={22} y2={92} stroke={C.muted} strokeWidth={2.5} />
          <Line x1={42} y1={64} x2={42} y2={92} stroke={C.muted} strokeWidth={2.5} />
          <Line x1={22} y1={64} x2={20} y2={36} stroke={C.muted} strokeWidth={2.5} />
        </>
      )}
      {props.includes('bottles') && (
        <>
          <Rect x={pose.handB[0] - 2.5} y={pose.handB[1] - 1} width={5} height={9} rx={1.5} fill="#7FB3D5" />
          <Rect x={pose.handA[0] - 2.5} y={pose.handA[1] - 1} width={5} height={9} rx={1.5} fill="#5DA0C8" />
        </>
      )}
    </>
  );
}
