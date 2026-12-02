import { Linking, Platform } from 'react-native';

import { MANAGE_SUBSCRIPTIONS_URL, REVENUECAT_API_KEY } from '@/config';
import { PREVIEW_PACKAGES, hasPremium, type PackageLike } from '@/lib/subscription.ts';

type RC = typeof import('react-native-purchases').default;
type Pkg = import('react-native-purchases').PurchasesPackage;
type Info = import('react-native-purchases').CustomerInfo;

/**
 * 'live'    — iPhone/Android app with a RevenueCat key: real App Store purchases
 *             (or simulated ones in Expo Go's Preview API Mode with a Test Store key).
 * 'preview' — web preview, or no key configured yet: plans use US list prices and
 *             "buying" just unlocks Steady+ on this device, for testing the flow.
 */
export const purchaseMode: 'live' | 'preview' = (Platform.OS === 'ios' || Platform.OS === 'android') && REVENUECAT_API_KEY ? 'live' : 'preview';

let rc: RC | null = null;
function sdk(): RC | null {
  if (purchaseMode !== 'live') return null;
  if (!rc) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    rc = (require('react-native-purchases') as { default: RC }).default;
  }
  return rc;
}

let configured = false;

/** Configures RevenueCat once and reports Steady+ status now and whenever it changes. */
export async function startPurchases(onPremium: (active: boolean) => void): Promise<() => void> {
  const Purchases = sdk();
  if (!Purchases || !REVENUECAT_API_KEY) return () => {};
  if (!configured) {
    Purchases.configure({ apiKey: REVENUECAT_API_KEY });
    configured = true;
  }
  const listener = (info: Info) => onPremium(hasPremium(info));
  Purchases.addCustomerInfoUpdateListener(listener);
  try {
    onPremium(hasPremium(await Purchases.getCustomerInfo()));
  } catch {
    // Offline: keep the last known status until RevenueCat answers.
  }
  return () => Purchases.removeCustomerInfoUpdateListener(listener);
}

export interface LoadedPlans {
  packages: PackageLike[];
  /** Native packages for purchasing, same order as `packages` (live mode only) */
  native: Pkg[];
}

export async function loadPlans(): Promise<LoadedPlans> {
  const Purchases = sdk();
  if (!Purchases) return { packages: PREVIEW_PACKAGES, native: [] };
  const offerings = await Purchases.getOfferings();
  const pkgs = offerings.current?.availablePackages ?? [];
  return { packages: pkgs as unknown as PackageLike[], native: pkgs };
}

export type PurchaseResult = { status: 'purchased' } | { status: 'cancelled' } | { status: 'pending' } | { status: 'error'; message: string };

export async function buy(plans: LoadedPlans, index: number): Promise<PurchaseResult> {
  const Purchases = sdk();
  if (!Purchases) return { status: 'purchased' }; // preview mode
  try {
    const { customerInfo } = await Purchases.purchasePackage(plans.native[index]);
    return hasPremium(customerInfo) ? { status: 'purchased' } : { status: 'pending' };
  } catch (e) {
    const err = e as { userCancelled?: boolean | null; code?: string; message?: string };
    if (err.userCancelled) return { status: 'cancelled' };
    if (err.code === Purchases.PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) return { status: 'pending' };
    return { status: 'error', message: err.message || 'The purchase didn’t go through. You weren’t charged.' };
  }
}

export async function restore(): Promise<{ active: boolean } | { error: string }> {
  const Purchases = sdk();
  if (!Purchases) return { error: 'Restoring needs the App Store version of Steady.' };
  try {
    return { active: hasPremium(await Purchases.restorePurchases()) };
  } catch (e) {
    return { error: (e as { message?: string }).message || 'Couldn’t reach the App Store. Check your connection and try again.' };
  }
}

/** Opens Apple's subscription management sheet (falls back to the App Store page). */
export async function manageSubscription(): Promise<void> {
  const Purchases = sdk();
  try {
    if (Purchases) return await Purchases.showManageSubscriptions();
  } catch {
    // fall through to the web page
  }
  await Linking.openURL(MANAGE_SUBSCRIPTIONS_URL);
}
