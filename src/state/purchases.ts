import Constants, { ExecutionEnvironment } from 'expo-constants';
import { AppState, Linking, Platform } from 'react-native';

import { MANAGE_SUBSCRIPTIONS_URL } from '@/config';
import { ANNUAL_ID, PREVIEW_PACKAGES, PRODUCT_IDS, hasPremium, monthlyEquivalent, monthlyLike, type PackageLike } from '@/lib/subscription.ts';

type IAP = typeof import('expo-iap');
type Purchase = import('expo-iap').Purchase;
type ProductSubscription = import('expo-iap').ProductSubscription;

/**
 * Subscriptions go straight through Apple's StoreKit 2 (expo-iap). StoreKit
 * signs every transaction and the phone verifies it, so no server is needed.
 *
 * 'live'    — the iPhone app (development, TestFlight or App Store build).
 * 'preview' — web preview and Expo Go (no StoreKit there): plans use US list
 *             prices and "buying" unlocks Steady+ on the device only.
 */
const isStoreClient = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
export const purchaseMode: 'live' | 'preview' = Platform.OS === 'ios' && !isStoreClient ? 'live' : 'preview';

let iap: IAP | null = null;
function sdk(): IAP | null {
  if (purchaseMode !== 'live') return null;
  if (!iap) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    iap = require('expo-iap') as IAP;
  }
  return iap;
}

let connecting: Promise<boolean> | null = null;
function connect(mod: IAP) {
  connecting ??= mod.initConnection().catch((e) => {
    connecting = null;
    throw e;
  });
  return connecting;
}

/** A purchase started on the paywall, waiting for StoreKit's answer through the listeners. */
let pending: { resolve: (r: PurchaseResult) => void } | null = null;

async function checkActive(mod: IAP): Promise<boolean> {
  return hasPremium(await mod.getActiveSubscriptions(PRODUCT_IDS));
}

/**
 * Connects to StoreKit, reports Steady+ status now and whenever it changes:
 * a purchase or renewal arriving, and every time the app comes back to the
 * foreground (expiry, refunds, cancellations).
 */
export async function startPurchases(onPremium: (active: boolean) => void): Promise<() => void> {
  const mod = sdk();
  if (!mod) return () => {};
  try {
    await connect(mod);
  } catch {
    return () => {}; // No App Store connection (offline): keep the last known status.
  }

  const updated = mod.purchaseUpdatedListener(async (purchase: Purchase) => {
    if (!PRODUCT_IDS.includes(purchase.productId)) return;
    try {
      // The transaction is already verified by StoreKit; finishing it tells Apple it was delivered.
      await mod.finishTransaction({ purchase, isConsumable: false });
    } catch {
      // Unfinished transactions are re-delivered on next launch; nothing is lost.
    }
    onPremium(true);
    pending?.resolve({ status: 'purchased' });
    pending = null;
  });

  const failed = mod.purchaseErrorListener((error: { code?: unknown; message?: string }) => {
    if (!pending) return;
    const code = String(error.code);
    pending.resolve(
      code === 'user-cancelled'
        ? { status: 'cancelled' }
        : code === 'deferred-payment' || code === 'pending'
          ? { status: 'pending' }
          : { status: 'error', message: error.message || 'The purchase didn’t go through. You weren’t charged.' },
    );
    pending = null;
  });

  const refresh = () => checkActive(mod).then(onPremium, () => {});
  refresh();
  const appState = AppState.addEventListener('change', (s) => s === 'active' && refresh());

  return () => {
    updated.remove();
    failed.remove();
    appState.remove();
  };
}

export interface LoadedPlans {
  packages: PackageLike[];
}

function toPackage(p: ProductSubscription): PackageLike {
  const annual = p.id === ANNUAL_ID;
  const price = typeof p.price === 'number' ? p.price : Number(p.price ?? 0);
  const ios = p as ProductSubscription & {
    introductoryPricePaymentModeIOS?: string;
    introductoryPriceSubscriptionPeriodIOS?: string | null;
    introductoryPriceNumberOfPeriodsIOS?: string | null;
  };
  const freeTrial = ios.introductoryPricePaymentModeIOS === 'free-trial' && ios.introductoryPriceSubscriptionPeriodIOS;
  return {
    identifier: p.id,
    packageType: annual ? 'ANNUAL' : 'MONTHLY',
    product: {
      price,
      priceString: p.displayPrice,
      currencyCode: p.currency,
      pricePerMonthString: annual ? (monthlyLike(p.displayPrice, price) ?? monthlyEquivalent(price, p.currency)) : p.displayPrice,
      introPrice: freeTrial
        ? {
            price: 0,
            priceString: '',
            cycles: Math.max(1, Number(ios.introductoryPriceNumberOfPeriodsIOS ?? 1) || 1),
            periodUnit: String(ios.introductoryPriceSubscriptionPeriodIOS).toUpperCase(),
            periodNumberOfUnits: 1,
          }
        : null,
    },
  };
}

export async function loadPlans(): Promise<LoadedPlans> {
  const mod = sdk();
  if (!mod) return { packages: PREVIEW_PACKAGES };
  await connect(mod);
  const products = ((await mod.fetchProducts({ skus: PRODUCT_IDS, type: 'subs' })) ?? []) as ProductSubscription[];
  // Annual first, then monthly — the order planOptions expects doesn't matter, but stable lists do.
  const packages = products.map(toPackage).sort((a, b) => (a.packageType === 'ANNUAL' ? -1 : b.packageType === 'ANNUAL' ? 1 : 0));
  return { packages };
}

export type PurchaseResult = { status: 'purchased' } | { status: 'cancelled' } | { status: 'pending' } | { status: 'error'; message: string };

export async function buy(plans: LoadedPlans, index: number): Promise<PurchaseResult> {
  const mod = sdk();
  if (!mod) return { status: 'purchased' }; // preview mode
  const sku = plans.packages[index]?.identifier;
  if (!sku) return { status: 'error', message: 'That plan isn’t available right now.' };
  try {
    await connect(mod);
    const result = new Promise<PurchaseResult>((resolve) => {
      pending = { resolve };
    });
    await mod.requestPurchase({ request: { apple: { sku } }, type: 'subs' });
    return await result;
  } catch (e) {
    pending = null;
    const err = e as { code?: string; message?: string };
    if (String(err.code) === 'user-cancelled') return { status: 'cancelled' };
    return { status: 'error', message: err.message || 'The purchase didn’t go through. You weren’t charged.' };
  }
}

export async function restore(): Promise<{ active: boolean } | { error: string }> {
  const mod = sdk();
  if (!mod) return { error: 'Restoring needs the App Store version of Steady.' };
  try {
    await connect(mod);
    await mod.restorePurchases();
    return { active: await checkActive(mod) };
  } catch (e) {
    return { error: (e as { message?: string }).message || 'Couldn’t reach the App Store. Check your connection and try again.' };
  }
}

/** Opens Apple's subscription management sheet (falls back to the App Store page). */
export async function manageSubscription(): Promise<void> {
  const mod = sdk();
  try {
    if (mod) {
      await connect(mod);
      return await mod.deepLinkToSubscriptions({});
    }
  } catch {
    // fall through to the web page
  }
  await Linking.openURL(MANAGE_SUBSCRIPTIONS_URL);
}
