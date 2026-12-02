/**
 * Settings that differ per environment. EXPO_PUBLIC_* values are read at build
 * time from `.env` (local) or EAS environment variables (cloud builds); see
 * `.env.example`. RevenueCat SDK keys are public keys meant to ship in apps.
 */
import { Platform } from 'react-native';

export const REVENUECAT_API_KEY: string | undefined =
  Platform.OS === 'ios'
    ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY
    : Platform.OS === 'android'
      ? process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY
      : undefined;

/**
 * Published legal pages (store/legal/*.html, hosted as claude.ai artifacts).
 * EXPO_PUBLIC_TERMS_URL / EXPO_PUBLIC_PRIVACY_URL override them, e.g. once
 * the pages move to your own website.
 */
export const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL || 'https://claude.ai/artifact/3pv1Jk27XDoGTaG4fND5fD';

export const PRIVACY_URL: string | undefined = process.env.EXPO_PUBLIC_PRIVACY_URL || 'https://claude.ai/artifact/QkDbZV3kQoyY3Ng4xq5V4k';

export const MANAGE_SUBSCRIPTIONS_URL = 'https://apps.apple.com/account/subscriptions';
