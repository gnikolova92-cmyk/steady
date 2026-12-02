/**
 * Paywall wording and subscription checks. Pure: works on plain objects
 * (mapped from StoreKit products by src/state/purchases.ts), so it can be
 * tested without the SDK and shared with the preview mode.
 */

/** App Store subscription product IDs (App Store Connect → Subscriptions → group "Steady+"). */
export const ANNUAL_ID = 'steady_plus_annual';
export const MONTHLY_ID = 'steady_plus_monthly';
export const PRODUCT_IDS = [ANNUAL_ID, MONTHLY_ID];

export interface IntroPriceLike {
  price: number;
  priceString: string;
  cycles: number;
  periodUnit: string; // DAY | WEEK | MONTH | YEAR
  periodNumberOfUnits: number;
}

export interface ProductLike {
  price: number;
  priceString: string;
  currencyCode: string;
  pricePerMonthString: string | null;
  introPrice: IntroPriceLike | null;
}

export interface PackageLike {
  identifier: string;
  packageType: string; // ANNUAL | MONTHLY | ...
  product: ProductLike;
}

export type PlanId = 'annual' | 'monthly';

export interface PlanOption {
  id: PlanId;
  /** Index into the package list it came from */
  index: number;
  title: string;
  price: string;
  sub: string;
  badge: string | null;
  cta: string;
  /** Auto-renewal terms shown under the button (App Review checks these). */
  legal: string;
}

/** "7-day free trial", "1-month free trial"; null when the intro offer isn't free. */
export function trialText(intro: IntroPriceLike | null): string | null {
  if (!intro || intro.price !== 0) return null;
  const n = intro.periodNumberOfUnits * Math.max(1, intro.cycles);
  const unit = intro.periodUnit.toUpperCase();
  if (unit === 'DAY') return `${n}-day free trial`;
  if (unit === 'WEEK') return `${n * 7}-day free trial`;
  if (unit === 'MONTH') return `${n}-month free trial`;
  if (unit === 'YEAR') return `${n}-year free trial`;
  return 'Free trial';
}

export function savingsPercent(annualPrice: number, monthlyPrice: number): number | null {
  if (!(annualPrice > 0 && monthlyPrice > 0)) return null;
  const pct = Math.round((1 - annualPrice / (monthlyPrice * 12)) * 100);
  return pct >= 5 ? pct : null;
}

const RENEWAL = 'Renews automatically unless cancelled at least 24 hours before the end of the period. Cancel anytime in Settings → Apple ID → Subscriptions.';

/** Annual first, then monthly; other package types are ignored. */
export function planOptions(packages: PackageLike[]): PlanOption[] {
  const annualIdx = packages.findIndex((p) => p.packageType === 'ANNUAL');
  const monthlyIdx = packages.findIndex((p) => p.packageType === 'MONTHLY');
  const annual = annualIdx >= 0 ? packages[annualIdx].product : null;
  const monthly = monthlyIdx >= 0 ? packages[monthlyIdx].product : null;
  const out: PlanOption[] = [];

  if (annual) {
    const trial = trialText(annual.introPrice);
    const save = monthly ? savingsPercent(annual.price, monthly.price) : null;
    out.push({
      id: 'annual',
      index: annualIdx,
      title: 'Annual',
      price: `${annual.priceString} / year`,
      sub: [trial, annual.pricePerMonthString ? `${annual.pricePerMonthString}/mo` : null].filter(Boolean).join(' · '),
      badge: save ? `SAVE ${save}%` : null,
      cta: trial ? `Start ${trial}` : 'Subscribe',
      legal: trial ? `${cap(trial)}, then ${annual.priceString}/year. ${RENEWAL}` : `${annual.priceString}/year. ${RENEWAL}`,
    });
  }
  if (monthly) {
    const trial = trialText(monthly.introPrice);
    out.push({
      id: 'monthly',
      index: monthlyIdx,
      title: 'Monthly',
      price: `${monthly.priceString} / month`,
      sub: trial ?? 'Cancel anytime',
      badge: null,
      cta: trial ? `Start ${trial}` : 'Subscribe',
      legal: trial ? `${cap(trial)}, then ${monthly.priceString}/month. ${RENEWAL}` : `${monthly.priceString}/month. ${RENEWAL}`,
    });
  }
  return out;
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** US list prices, used in preview mode (web preview and Expo Go, which have no StoreKit). */
export const PREVIEW_PACKAGES: PackageLike[] = [
  {
    identifier: '$rc_annual',
    packageType: 'ANNUAL',
    product: {
      price: 49.99,
      priceString: '$49.99',
      currencyCode: 'USD',
      pricePerMonthString: '$4.17',
      introPrice: { price: 0, priceString: '$0.00', cycles: 1, periodUnit: 'WEEK', periodNumberOfUnits: 1 },
    },
  },
  {
    identifier: '$rc_monthly',
    packageType: 'MONTHLY',
    product: { price: 9.99, priceString: '$9.99', currencyCode: 'USD', pricePerMonthString: '$9.99', introPrice: null },
  },
];

/** Steady+ is on when StoreKit reports an active subscription to either product. */
export function hasPremium(active: { productId: string; isActive: boolean }[] | null | undefined): boolean {
  return !!active?.some((a) => a.isActive && PRODUCT_IDS.includes(a.productId));
}

/**
 * Per-month figure written in the same style as Apple's display price, so the
 * paywall never mixes "$49.99" with "4,17 US$" when the phone's region formats
 * money differently from the App Store storefront. Null if the price has no
 * recognisable number.
 */
export function monthlyLike(displayPrice: string, yearPrice: number): string | null {
  if (!(yearPrice > 0)) return null;
  const m = displayPrice.match(/\d[\d\s.,\u00a0\u202f']*/);
  if (!m) return null;
  const num = m[0].replace(/[\s\u00a0\u202f]+$/, '');
  const dec = num.match(/([.,])(\d{1,2})$/);
  const digits = dec ? dec[2].length : 0;
  let out = (Math.round((yearPrice / 12) * 10 ** digits) / 10 ** digits).toFixed(digits);
  if (dec) out = out.replace('.', dec[1]);
  return displayPrice.replace(num, out);
}

/** "$4.17" for $49.99/year — the per-month figure shown under the annual plan. */
export function monthlyEquivalent(yearPrice: number, currency: string, locale?: string): string | null {
  if (!(yearPrice > 0)) return null;
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(Math.round((yearPrice / 12) * 100) / 100);
  } catch {
    return null;
  }
}
