/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PREVIEW_PACKAGES, hasPremium, monthlyEquivalent, monthlyLike, planOptions, savingsPercent, trialText, type PackageLike } from './subscription.ts';

test('trial wording', () => {
  assert.equal(trialText({ price: 0, priceString: '$0', cycles: 1, periodUnit: 'WEEK', periodNumberOfUnits: 1 }), '7-day free trial');
  assert.equal(trialText({ price: 0, priceString: '$0', cycles: 1, periodUnit: 'DAY', periodNumberOfUnits: 3 }), '3-day free trial');
  assert.equal(trialText({ price: 0, priceString: '$0', cycles: 1, periodUnit: 'MONTH', periodNumberOfUnits: 1 }), '1-month free trial');
  assert.equal(trialText({ price: 1.99, priceString: '$1.99', cycles: 1, periodUnit: 'MONTH', periodNumberOfUnits: 1 }), null, 'paid intro is not a free trial');
  assert.equal(trialText(null), null);
});

test('savings rounds and ignores tiny or invalid differences', () => {
  assert.equal(savingsPercent(49.99, 9.99), 58);
  assert.equal(savingsPercent(115, 9.99), null);
  assert.equal(savingsPercent(0, 9.99), null);
});

test('preview plans match the paywall copy', () => {
  const [annual, monthly] = planOptions(PREVIEW_PACKAGES);
  assert.equal(annual.price, '$49.99 / year');
  assert.equal(annual.sub, '7-day free trial · $4.17/mo');
  assert.equal(annual.badge, 'SAVE 58%');
  assert.equal(annual.cta, 'Start 7-day free trial');
  assert.match(annual.legal, /^7-day free trial, then \$49\.99\/year\. Renews automatically/);
  assert.equal(monthly.price, '$9.99 / month');
  assert.equal(monthly.cta, 'Subscribe');
  assert.equal(monthly.index, 1);
});

test('localized prices pass through; missing packages are skipped', () => {
  const eur: PackageLike[] = [
    { identifier: 'm', packageType: 'MONTHLY', product: { price: 10.99, priceString: '10,99 €', currencyCode: 'EUR', pricePerMonthString: '10,99 €', introPrice: null } },
    { identifier: 'w', packageType: 'WEEKLY', product: { price: 3, priceString: '3 €', currencyCode: 'EUR', pricePerMonthString: null, introPrice: null } },
  ];
  const plans = planOptions(eur);
  assert.equal(plans.length, 1);
  assert.equal(plans[0].price, '10,99 € / month');
  assert.equal(plans[0].index, 0);
  assert.deepEqual(planOptions([]), []);
});

test('active subscription check', () => {
  assert.equal(hasPremium([{ productId: 'steady_plus_annual', isActive: true }]), true);
  assert.equal(hasPremium([{ productId: 'steady_plus_monthly', isActive: false }]), false);
  assert.equal(hasPremium([{ productId: 'other', isActive: true }]), false);
  assert.equal(hasPremium(null), false);
});

test('monthly equivalent of a yearly price', () => {
  assert.equal(monthlyEquivalent(49.99, 'USD', 'en-US'), '$4.17');
  assert.equal(monthlyEquivalent(0, 'USD', 'en-US'), null);
  assert.equal(monthlyEquivalent(49.99, 'NOT-A-CURRENCY', 'en-US'), null);
});

test('per-month price follows the App Store display price style', () => {
  assert.equal(monthlyLike('$49.99', 49.99), '$4.17');
  assert.equal(monthlyLike('49,99 €', 49.99), '4,17 €');
  assert.equal(monthlyLike('US$49.99', 49.99), 'US$4.17');
  assert.equal(monthlyLike('¥7,000', 7000), '¥583');
  assert.equal(monthlyLike('£49.99', 0), null);
  assert.equal(monthlyLike('free', 49.99), null);
});
