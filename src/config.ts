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

/** Apple's standard licence agreement is the default; replace with your own Terms page when it is published. */
export const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL || 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

/** Required before App Store submission: the published Privacy Policy. */
export const PRIVACY_URL: string | undefined = process.env.EXPO_PUBLIC_PRIVACY_URL || undefined;

export const MANAGE_SUBSCRIPTIONS_URL = 'https://apps.apple.com/account/subscriptions';
