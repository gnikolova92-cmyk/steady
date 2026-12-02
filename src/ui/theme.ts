import { useColorScheme } from 'react-native';

export interface Palette {
  bg: string;
  card: string;
  ink: string;
  muted: string;
  line: string;
  brand: string;
  brandSoft: string;
  /** Text/icons on a brand-colored surface */
  onBrand: string;
  onBrandMuted: string;
  zone: string;
  warn: string;
  warnSoft: string;
  gold: string;
  /** Text on gold badges */
  onGold: string;
  /** The far-side limbs of the exercise figures */
  limbBack: string;
}

export const LIGHT: Palette = {
  bg: '#F6F4EF',
  card: '#FFFFFF',
  ink: '#1D2A26',
  muted: '#5A6661',
  line: '#E4E0D7',
  brand: '#2F6B57',
  brandSoft: '#DCEBE3',
  onBrand: '#FFFFFF',
  onBrandMuted: '#CFE6DA',
  zone: '#CFE6DA',
  warn: '#9E4421',
  warnSoft: '#F8E5DA',
  gold: '#C99A2E',
  onGold: '#2A1F05',
  limbBack: '#9AA59F',
};

/** Dark: a lighter green so text and controls keep contrast on near-black. */
export const DARK: Palette = {
  bg: '#0F1513',
  card: '#18201D',
  ink: '#E6ECE9',
  muted: '#9AA8A2',
  line: '#2A3531',
  brand: '#6CC49F',
  brandSoft: '#1D3A2E',
  onBrand: '#0D1A14',
  onBrandMuted: '#1F4A39',
  zone: '#1F4334',
  warn: '#EE9A70',
  warnSoft: '#3B2620',
  gold: '#E2B04A',
  onGold: '#2A1F05',
  limbBack: '#5C6B65',
};

/** The palette for the phone's current appearance (follows Light/Dark mode live). */
export function useColors(): Palette {
  return useColorScheme() === 'dark' ? DARK : LIGHT;
}

export const R = 16;
export const PAD = 16;
