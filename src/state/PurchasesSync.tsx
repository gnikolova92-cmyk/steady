import { useEffect } from 'react';

import { purchaseMode, startPurchases } from './purchases';
import { useStore } from './store';

/**
 * Keeps the app's Steady+ flag in line with the App Store (StoreKit): on launch,
 * after a purchase or restore, and each time the app returns to the foreground
 * (renewal, expiry, refund). The stored flag is only a
 * last-known value for starting offline.
 */
export function PurchasesSync() {
  const { ready, setPremium } = useStore();

  useEffect(() => {
    if (!ready || purchaseMode !== 'live') return;
    let stop = () => {};
    let cancelled = false;
    startPurchases(setPremium).then((s) => (cancelled ? s() : (stop = s)));
    return () => {
      cancelled = true;
      stop();
    };
  }, [ready, setPremium]);

  return null;
}
