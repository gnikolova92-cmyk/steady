export type GlpStatus = 'on' | 'tapering' | 'stopped';
export type Fear = 'regain' | 'food_noise' | 'muscle' | 'cravings';
export type Medication = 'semaglutide' | 'tirzepatide' | 'liraglutide' | 'oral' | 'other';
export type WeightUnit = 'kg' | 'lb';

export interface Profile {
  status: GlpStatus;
  medication: Medication;
  /** ISO date (YYYY-MM-DD) of the last dose, if stopped */
  lastDoseDate: string | null;
  startWeight: number;
  currentWeight: number;
  goalWeight: number;
  unit: WeightUnit;
  /** First worry picked; kept so older versions and backups still read it. */
  fear: Fear;
  /** Every worry picked in onboarding (several allowed). */
  fears?: Fear[];
  /** Daily protein target in grams */
  proteinTarget: number;
  /** Show only vegetarian foods and meals in the protein guide */
  vegetarian?: boolean;
  /** Strength workout level: 1 beginner, 2 regular, 3 strong */
  strengthLevel?: 1 | 2 | 3;
  /** Chime when a rest or hold ends (default on) */
  workoutSound?: boolean;
  createdAt: string;
}

/** One check-in per calendar day (YYYY-MM-DD). Scales are 1 (low) – 5 (high). */
export interface CheckIn {
  date: string;
  weight: number | null;
  appetite: number | null;
  foodNoise: number | null;
  mood: number | null;
  protein: number;
  /** Shown only: this day's weight came from Apple Health (never saved or backed up) */
  weightFromHealth?: boolean;
}

/** A user-logged dose step. The app never prescribes doses. */
export interface TaperStep {
  id: string;
  date: string;
  dose: string;
  note: string;
}
