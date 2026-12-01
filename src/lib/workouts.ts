/**
 * Home strength workouts: exercises (with stick-figure poses), routines and
 * the logic that sequences them and tracks the weekly goal. Pure, no React.
 */
import { addDays, parseISODate, toISODate } from './dates.ts';

export type Pt = [number, number];

/**
 * Side-view stick figure in a 100×100 box, facing right. Limbs "a" are drawn
 * in front, limbs "b" behind (lighter). Floor is y = 92.
 */
export interface Pose {
  head: Pt;
  neck: Pt;
  hip: Pt;
  elbowA: Pt;
  handA: Pt;
  elbowB: Pt;
  handB: Pt;
  kneeA: Pt;
  footA: Pt;
  kneeB: Pt;
  footB: Pt;
}

export type Prop = 'chair' | 'wall' | 'step' | 'bottles' | 'mat';

export interface Exercise {
  id: string;
  name: string;
  focus: string;
  /** What you need, in plain words */
  equipment: string;
  props: Prop[];
  /** Counted per side (lunges, step-ups): reps are per leg/arm */
  perSide?: boolean;
  /** Held for time rather than counted */
  timed?: boolean;
  cues: string[];
  easier: string;
  harder: string;
  /** Start and end of the movement; identical for holds */
  poses: [Pose, Pose];
}

// Pose helpers -------------------------------------------------------------

/** Standing upright at x, arms hanging. */
function standing(x = 50): Pose {
  return {
    head: [x, 14],
    neck: [x, 23],
    hip: [x, 52],
    elbowA: [x + 1, 37],
    handA: [x + 2, 51],
    elbowB: [x - 1, 37],
    handB: [x - 2, 51],
    kneeA: [x + 1, 71],
    footA: [x + 2, 90],
    kneeB: [x - 1, 71],
    footB: [x - 2, 90],
  };
}

function pose(base: Pose, patch: Partial<Pose>): Pose {
  return { ...base, ...patch };
}

const STAND = standing(50);

export const EXERCISES: Exercise[] = [
  {
    id: 'chair_squat',
    name: 'Chair squat',
    focus: 'Legs & glutes',
    equipment: 'A sturdy chair',
    props: ['chair'],
    cues: ['Feet hip-width, chair behind you.', 'Sit back slowly until you lightly touch the seat.', 'Push through your heels to stand tall.'],
    easier: 'Sit fully down between reps and use your hands on your thighs.',
    harder: 'Hover 1 cm above the seat without touching, or hold water bottles.',
    poses: [
      pose(standing(58), { elbowA: [64, 33], handA: [74, 33], elbowB: [62, 34], handB: [72, 34] }),
      {
        head: [56, 33],
        neck: [52, 41],
        hip: [38, 64],
        elbowA: [60, 47],
        handA: [72, 46],
        elbowB: [58, 48],
        handB: [70, 47],
        kneeA: [58, 64],
        footA: [58, 90],
        kneeB: [56, 65],
        footB: [55, 90],
      },
    ],
  },
  {
    id: 'wall_pushup',
    name: 'Wall push-up',
    focus: 'Chest, shoulders & arms',
    equipment: 'A wall',
    props: ['wall'],
    cues: ['Hands on the wall at shoulder height, a step wider than shoulders.', 'Keep a straight line from head to heels.', 'Bend elbows to bring your chest toward the wall, then press away.'],
    easier: 'Stand closer to the wall.',
    harder: 'Use a kitchen counter or sturdy table instead of the wall.',
    poses: [
      {
        head: [69, 28],
        neck: [64, 35],
        hip: [50, 61],
        elbowA: [76, 36],
        handA: [87, 36],
        elbowB: [75, 37],
        handB: [87, 38],
        kneeA: [42, 76],
        footA: [35, 90],
        kneeB: [41, 76],
        footB: [33, 90],
      },
      {
        head: [77, 25],
        neck: [72, 32],
        hip: [53, 60],
        elbowA: [75, 45],
        handA: [87, 36],
        elbowB: [74, 46],
        handB: [87, 38],
        kneeA: [44, 75],
        footA: [35, 90],
        kneeB: [43, 75],
        footB: [33, 90],
      },
    ],
  },
  {
    id: 'glute_bridge',
    name: 'Glute bridge',
    focus: 'Glutes & lower back',
    equipment: 'Floor or a mat',
    props: ['mat'],
    cues: ['Lie on your back, knees bent, feet flat.', 'Squeeze your glutes and lift your hips until knees, hips and shoulders line up.', 'Pause for a second, lower slowly.'],
    easier: 'Lift only halfway.',
    harder: 'Do it on one leg, or hold a bottle on your hips.',
    poses: [
      {
        head: [14, 84],
        neck: [22, 87],
        hip: [48, 88],
        elbowA: [32, 89],
        handA: [42, 89],
        elbowB: [31, 89],
        handB: [41, 89],
        kneeA: [62, 72],
        footA: [72, 90],
        kneeB: [61, 72],
        footB: [70, 90],
      },
      {
        head: [14, 84],
        neck: [22, 86],
        hip: [46, 70],
        elbowA: [32, 89],
        handA: [42, 89],
        elbowB: [31, 89],
        handB: [41, 89],
        kneeA: [64, 66],
        footA: [72, 90],
        kneeB: [63, 66],
        footB: [70, 90],
      },
    ],
  },
  {
    id: 'reverse_lunge',
    name: 'Reverse lunge',
    focus: 'Legs, glutes & balance',
    equipment: 'Nothing (a chair for balance if you like)',
    props: [],
    perSide: true,
    cues: ['Stand tall, step one foot back.', 'Lower until your back knee hovers above the floor.', 'Push through the front heel to return. Alternate legs.'],
    easier: 'Take a shorter step and hold a chair back.',
    harder: 'Hold water bottles at your sides.',
    poses: [
      pose(STAND, { elbowA: [54, 38], handA: [52, 50], elbowB: [46, 38], handB: [48, 50] }),
      {
        head: [50, 30],
        neck: [50, 39],
        hip: [48, 66],
        elbowA: [53, 52],
        handA: [51, 64],
        elbowB: [45, 52],
        handB: [46, 64],
        kneeA: [64, 72],
        footA: [64, 90],
        kneeB: [38, 85],
        footB: [24, 90],
      },
    ],
  },
  {
    id: 'bottle_row',
    name: 'Bent-over row',
    focus: 'Upper back & posture',
    equipment: 'Two full water bottles (or dumbbells)',
    props: ['bottles'],
    cues: ['Soft knees, hinge forward with a flat back.', 'Pull the bottles toward your hips, squeezing shoulder blades together.', 'Lower with control.'],
    easier: 'Rest one hand on a table and row one arm at a time.',
    harder: 'Use heavier bottles or pause 2 seconds at the top.',
    poses: [
      {
        head: [74, 38],
        neck: [66, 44],
        hip: [44, 56],
        elbowA: [67, 57],
        handA: [67, 70],
        elbowB: [65, 57],
        handB: [65, 70],
        kneeA: [50, 73],
        footA: [50, 90],
        kneeB: [48, 73],
        footB: [47, 90],
      },
      {
        head: [74, 38],
        neck: [66, 44],
        hip: [44, 56],
        elbowA: [54, 44],
        handA: [58, 56],
        elbowB: [53, 45],
        handB: [57, 57],
        kneeA: [50, 73],
        footA: [50, 90],
        kneeB: [48, 73],
        footB: [47, 90],
      },
    ],
  },
  {
    id: 'overhead_press',
    name: 'Overhead press',
    focus: 'Shoulders & arms',
    equipment: 'Two water bottles (or dumbbells)',
    props: ['bottles'],
    cues: ['Stand tall, bottles at shoulder height.', 'Press straight up without arching your back.', 'Lower slowly back to your shoulders.'],
    easier: 'Sit on a chair and use lighter bottles.',
    harder: 'Press one arm at a time and pause at the top.',
    poses: [
      pose(STAND, { elbowA: [56, 33], handA: [55, 21], elbowB: [44, 33], handB: [45, 21] }),
      pose(STAND, { elbowA: [53, 12], handA: [53, 2], elbowB: [47, 12], handB: [47, 2] }),
    ],
  },
  {
    id: 'dead_bug',
    name: 'Dead bug',
    focus: 'Core',
    equipment: 'Floor or a mat',
    props: ['mat'],
    perSide: true,
    cues: ['Lie on your back, arms up, knees bent at 90° over your hips.', 'Press your lower back into the floor.', 'Slowly reach one arm back and the opposite leg out, then switch.'],
    easier: 'Move only the legs, keep arms still.',
    harder: 'Move slower — 4 seconds out, 4 seconds back.',
    poses: [
      {
        head: [16, 84],
        neck: [24, 87],
        hip: [50, 88],
        elbowA: [26, 76],
        handA: [27, 64],
        elbowB: [25, 76],
        handB: [26, 64],
        kneeA: [51, 72],
        footA: [64, 72],
        kneeB: [50, 72],
        footB: [63, 72],
      },
      {
        head: [16, 84],
        neck: [24, 87],
        hip: [50, 88],
        elbowA: [15, 78],
        handA: [5, 82],
        elbowB: [25, 76],
        handB: [26, 64],
        kneeA: [51, 72],
        footA: [64, 72],
        kneeB: [66, 84],
        footB: [82, 86],
      },
    ],
  },
  {
    id: 'bird_dog',
    name: 'Bird dog',
    focus: 'Core & back',
    equipment: 'Floor or a mat',
    props: ['mat'],
    perSide: true,
    cues: ['On hands and knees, hands under shoulders.', 'Reach one arm forward and the opposite leg back until level.', 'Hold 2 seconds without twisting, then switch.'],
    easier: 'Move only the leg, or only the arm.',
    harder: 'Touch elbow to knee under your body between reps.',
    poses: [
      {
        head: [24, 64],
        neck: [31, 69],
        hip: [62, 70],
        elbowA: [32, 80],
        handA: [32, 90],
        elbowB: [30, 80],
        handB: [30, 90],
        kneeA: [62, 90],
        footA: [78, 90],
        kneeB: [60, 90],
        footB: [76, 90],
      },
      {
        head: [24, 64],
        neck: [31, 69],
        hip: [62, 70],
        elbowA: [19, 68],
        handA: [7, 66],
        elbowB: [30, 80],
        handB: [30, 90],
        kneeA: [62, 90],
        footA: [78, 90],
        kneeB: [78, 70],
        footB: [94, 69],
      },
    ],
  },
  {
    id: 'calf_raise',
    name: 'Calf raise',
    focus: 'Calves & ankles',
    equipment: 'Nothing (a wall for balance)',
    props: ['wall'],
    cues: ['Stand tall, fingertips on the wall for balance.', 'Rise onto the balls of your feet as high as you can.', 'Lower slowly.'],
    easier: 'Hold the wall with both hands.',
    harder: 'Do one leg at a time.',
    poses: [
      pose(standing(60), { elbowA: [70, 34], handA: [87, 34], elbowB: [68, 35], handB: [87, 36] }),
      {
        ...pose(standing(60), { elbowA: [70, 29], handA: [87, 29], elbowB: [68, 30], handB: [87, 31] }),
        head: [60, 9],
        neck: [60, 18],
        hip: [60, 47],
        kneeA: [61, 66],
        footA: [62, 85],
        kneeB: [59, 66],
        footB: [58, 85],
      },
    ],
  },
  {
    id: 'plank',
    name: 'Forearm plank',
    focus: 'Core & shoulders',
    equipment: 'Floor or a mat',
    props: ['mat'],
    timed: true,
    cues: ['Forearms on the floor, elbows under shoulders.', 'Straight line from head to heels — don’t let hips sag.', 'Breathe steadily.'],
    easier: 'Keep your knees on the floor.',
    harder: 'Lift one foot for a few seconds at a time.',
    poses: [
      {
        head: [24, 74],
        neck: [31, 78],
        hip: [60, 80],
        elbowA: [31, 90],
        handA: [42, 90],
        elbowB: [29, 90],
        handB: [40, 90],
        kneeA: [75, 85],
        footA: [91, 89],
        kneeB: [74, 85],
        footB: [90, 89],
      },
      {
        head: [24, 74],
        neck: [31, 78],
        hip: [60, 80],
        elbowA: [31, 90],
        handA: [42, 90],
        elbowB: [29, 90],
        handB: [40, 90],
        kneeA: [75, 85],
        footA: [91, 89],
        kneeB: [74, 85],
        footB: [90, 89],
      },
    ],
  },
  {
    id: 'step_up',
    name: 'Step-up',
    focus: 'Legs, glutes & balance',
    equipment: 'A bottom stair or sturdy step',
    props: ['step'],
    perSide: true,
    cues: ['Put one whole foot on the step.', 'Push through that heel to stand up on the step.', 'Step down with control. Do all reps, then switch legs.'],
    easier: 'Hold a railing, use a lower step.',
    harder: 'Hold water bottles, or slow down the step-down.',
    poses: [
      {
        head: [44, 14],
        neck: [44, 23],
        hip: [44, 52],
        elbowA: [45, 37],
        handA: [46, 51],
        elbowB: [43, 37],
        handB: [42, 51],
        kneeA: [60, 64],
        footA: [64, 83],
        kneeB: [44, 71],
        footB: [44, 90],
      },
      {
        head: [64, 8],
        neck: [64, 17],
        hip: [64, 46],
        elbowA: [65, 31],
        handA: [66, 45],
        elbowB: [63, 31],
        handB: [62, 45],
        kneeA: [64, 65],
        footA: [65, 83],
        kneeB: [60, 66],
        footB: [56, 82],
      },
    ],
  },
  {
    id: 'hip_hinge',
    name: 'Hip hinge (Romanian deadlift)',
    focus: 'Hamstrings, glutes & back',
    equipment: 'Two water bottles (or dumbbells)',
    props: ['bottles'],
    cues: ['Stand tall, bottles in front of your thighs, soft knees.', 'Push your hips back and slide the bottles down your legs, back flat.', 'Stop at mid-shin, squeeze glutes to stand.'],
    easier: 'Go only to your knees, no weight.',
    harder: 'Do it on one leg with a hand on the wall.',
    poses: [
      pose(STAND, { elbowA: [53, 38], handA: [54, 54], elbowB: [51, 38], handB: [52, 54] }),
      {
        head: [76, 38],
        neck: [68, 43],
        hip: [42, 52],
        elbowA: [68, 56],
        handA: [66, 68],
        elbowB: [66, 56],
        handB: [64, 68],
        kneeA: [48, 71],
        footA: [50, 90],
        kneeB: [46, 71],
        footB: [47, 90],
      },
    ],
  },
];

const EX_BY_ID = new Map(EXERCISES.map((e) => [e.id, e]));
export function exercise(id: string): Exercise {
  const e = EX_BY_ID.get(id);
  if (!e) throw new Error(`Unknown exercise: ${id}`);
  return e;
}

// Routines -----------------------------------------------------------------

export type Level = 1 | 2 | 3;
export const LEVEL_LABEL: Record<Level, string> = { 1: 'Beginner', 2: 'Regular', 3: 'Strong' };

export interface RoutineItem {
  ex: string;
  reps?: number;
  seconds?: number;
}

export interface Routine {
  id: string;
  name: string;
  level: Level;
  description: string;
  rounds: number;
  /** Rest after each exercise, seconds */
  rest: number;
  items: RoutineItem[];
  /** Included in the free version */
  free?: boolean;
}

export const ROUTINES: Routine[] = [
  {
    id: 'starter',
    name: 'Full-body starter',
    level: 1,
    description: 'The place to begin. Five moves that cover legs, back, chest and core.',
    rounds: 2,
    rest: 40,
    free: true,
    items: [
      { ex: 'chair_squat', reps: 10 },
      { ex: 'wall_pushup', reps: 10 },
      { ex: 'glute_bridge', reps: 12 },
      { ex: 'bottle_row', reps: 10 },
      { ex: 'dead_bug', reps: 6 },
    ],
  },
  {
    id: 'busy_day',
    name: '10-minute busy day',
    level: 1,
    description: 'Short on time? Three moves, no floor work, done in ten minutes.',
    rounds: 3,
    rest: 30,
    free: true,
    items: [
      { ex: 'chair_squat', reps: 10 },
      { ex: 'wall_pushup', reps: 10 },
      { ex: 'calf_raise', reps: 15 },
    ],
  },
  {
    id: 'chair_friendly',
    name: 'Gentle & low-impact',
    level: 1,
    description: 'Standing and wall-supported moves — kind to knees and easy on balance.',
    rounds: 2,
    rest: 40,
    items: [
      { ex: 'chair_squat', reps: 8 },
      { ex: 'wall_pushup', reps: 8 },
      { ex: 'overhead_press', reps: 10 },
      { ex: 'calf_raise', reps: 12 },
      { ex: 'bottle_row', reps: 10 },
    ],
  },
  {
    id: 'legs_glutes',
    name: 'Legs & glutes',
    level: 2,
    description: 'Your biggest muscles burn the most energy — this is the session that protects them.',
    rounds: 3,
    rest: 35,
    items: [
      { ex: 'chair_squat', reps: 12 },
      { ex: 'reverse_lunge', reps: 8 },
      { ex: 'glute_bridge', reps: 15 },
      { ex: 'hip_hinge', reps: 10 },
      { ex: 'calf_raise', reps: 15 },
    ],
  },
  {
    id: 'upper_posture',
    name: 'Upper body & posture',
    level: 2,
    description: 'Back, shoulders and arms — for standing tall and carrying shopping with ease.',
    rounds: 3,
    rest: 35,
    items: [
      { ex: 'wall_pushup', reps: 12 },
      { ex: 'bottle_row', reps: 12 },
      { ex: 'overhead_press', reps: 10 },
      { ex: 'bird_dog', reps: 6 },
    ],
  },
  {
    id: 'core_balance',
    name: 'Core & balance',
    level: 2,
    description: 'A steady middle and better balance. All on the floor — grab a mat.',
    rounds: 3,
    rest: 30,
    items: [
      { ex: 'dead_bug', reps: 8 },
      { ex: 'bird_dog', reps: 8 },
      { ex: 'glute_bridge', reps: 12 },
      { ex: 'plank', seconds: 25 },
    ],
  },
  {
    id: 'full_builder',
    name: 'Full-body builder',
    level: 2,
    description: 'The step up from the starter: more reps, lunges and hinges added.',
    rounds: 3,
    rest: 35,
    items: [
      { ex: 'chair_squat', reps: 12 },
      { ex: 'wall_pushup', reps: 12 },
      { ex: 'reverse_lunge', reps: 8 },
      { ex: 'bottle_row', reps: 12 },
      { ex: 'plank', seconds: 25 },
    ],
  },
  {
    id: 'full_strong',
    name: 'Full-body strong',
    level: 3,
    description: 'For when the builder feels easy: step-ups, hinges and longer holds.',
    rounds: 3,
    rest: 30,
    items: [
      { ex: 'step_up', reps: 8 },
      { ex: 'wall_pushup', reps: 15 },
      { ex: 'hip_hinge', reps: 12 },
      { ex: 'bottle_row', reps: 15 },
      { ex: 'plank', seconds: 40 },
    ],
  },
];

const ROUTINE_BY_ID = new Map(ROUTINES.map((r) => [r.id, r]));
export function routine(id: string): Routine | undefined {
  return ROUTINE_BY_ID.get(id);
}

/** Estimated time of one rep, seconds (controlled tempo). */
export const SECONDS_PER_REP = 3.5;

export function itemSeconds(item: RoutineItem): number {
  if (item.seconds) return item.seconds;
  const ex = exercise(item.ex);
  return Math.round((item.reps ?? 0) * SECONDS_PER_REP * (ex.perSide ? 2 : 1));
}

/** Total minutes including rests (no rest after the very last exercise). */
export function routineMinutes(r: Routine): number {
  const perRound = r.items.reduce((s, it) => s + itemSeconds(it) + r.rest, 0);
  return Math.round((perRound * r.rounds - r.rest) / 60);
}

export function itemLabel(item: RoutineItem): string {
  if (item.seconds) return `${item.seconds} sec`;
  return exercise(item.ex).perSide ? `${item.reps} each side` : `${item.reps} reps`;
}

export type Step =
  | { kind: 'exercise'; item: RoutineItem; round: number; index: number }
  | { kind: 'rest'; seconds: number; next: RoutineItem; round: number };

/** The guided sequence: every exercise of every round, with a rest between each. */
export function buildSteps(r: Routine): Step[] {
  const steps: Step[] = [];
  for (let round = 1; round <= r.rounds; round++) {
    r.items.forEach((item, index) => {
      steps.push({ kind: 'exercise', item, round, index });
      const last = round === r.rounds && index === r.items.length - 1;
      if (!last) {
        const next = r.items[(index + 1) % r.items.length];
        steps.push({ kind: 'rest', seconds: r.rest, next, round: index === r.items.length - 1 ? round + 1 : round });
      }
    });
  }
  return steps;
}

// Tracking -----------------------------------------------------------------

export interface WorkoutLogEntry {
  id: string;
  date: string;
  routineId: string;
}

/** Monday of the week containing `date`. */
export function weekStart(date: string): string {
  const day = parseISODate(date).getDay(); // 0 = Sunday
  return addDays(date, -((day + 6) % 7));
}

export function sessionsThisWeek(log: WorkoutLogEntry[], today: string): WorkoutLogEntry[] {
  const start = weekStart(today);
  return log.filter((w) => w.date >= start && w.date <= today);
}

/** Dates (Mon–Sun) of this week, for the progress dots. */
export function weekDays(today: string): string[] {
  const start = weekStart(today);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/**
 * Next routine to suggest: at the user's level (falling back to easier ones),
 * available on their plan, least recently done first. Ties keep list order.
 */
export function nextRoutine(log: WorkoutLogEntry[], level: Level, premium: boolean): Routine {
  const available = ROUTINES.filter((r) => premium || r.free);
  const atLevel = available.filter((r) => r.level === level);
  const pool = atLevel.length ? atLevel : available.filter((r) => r.level <= level);
  const candidates = pool.length ? pool : available;
  const lastDone = (id: string) => log.filter((w) => w.routineId === id).reduce((m, w) => (w.date > m ? w.date : m), '');
  return [...candidates].sort((a, b) => lastDone(a.id).localeCompare(lastDone(b.id)))[0];
}

export function todayISO(now = new Date()): string {
  return toISODate(now);
}
