# Steady: GLP-1 Maintenance

An iOS-first Expo app for people tapering off or stopping GLP-1 medication who want to keep the weight off.
It's a wellness tracker, not medical advice. Data stays on the device.

## What's built (MVP v0.1)

| Area | Free | Steady+ |
|---|---|---|
| Onboarding (status, medication, weights, main worry) → "Keep Plan" → paywall | ✓ | |
| 15-second daily check-in: weight, appetite, food noise, mood | ✓ | |
| Protein counter (+10/20/30 g) with a target from your goal weight | ✓ | |
| Protein guide: "fill my gap" suggestions, 32 foods with portions, one-tap logging, vegetarian filter | ✓ | |
| Example protein day for your target | 1 example | new example any time |
| Meal ideas with ingredients and steps (20) | 1 per meal type | all |
| Streak, days off GLP-1, keep zone (±2.5% of goal) | ✓ | |
| Keep-zone chart and history | last 7 days | 7 / 30 / 90 days, full history |
| Early regain alert | teaser only | full explanation |
| Personal insight (protein vs food noise) | | ✓ |
| Weekly Keep Plan (protein, strength sessions, one focus) | | ✓ |
| Taper log (dose steps the user enters) | | ✓ |
| Doctor report: PDF with weekly averages, chart, and before/after each dose change; share via iOS share sheet | | ✓ |
| Strength workouts: 12 home exercises with animated stick figures, easier/harder options, guided player (reps, timers, rests, rounds) | 2 routines | all 8 routines |
| Weekly strength goal (Mon–Sun) on Today and the Move tab; sessions counted in the doctor report | ✓ | |
| Edit or fill in past days (weight, ratings, protein), clear a day | last 7 days | full history |
| Settings: goal and start weight, kg/lb (converts all history), protein target, GLP-1 status/medication/last dose, vegetarian, strength level, reminders | ✓ | |
| Backup: save to Files/iCloud/email via share sheet, restore with preview (also from onboarding on a new phone) | ✓ | |
| Apple Health (iPhone): weigh-ins (shown on days without a typed weight), daily steps and sleep; steps & sleep card, sleep/appetite insight, averages in the doctor report. Health data is kept in iOS's Caches folder (never in iCloud/device backups or backup files) and re-syncs if iOS clears it | ✓ | |
| Reminders: daily check-in (choose time), Monday plan, 8 pm nudge only on days without a check-in | ✓ | |

**Alert rule (v1):** the 7-day average weight is at least 1% above the top of the keep zone, **or** appetite is 4 or higher for 3+ days in a row.
The logic is in `src/lib/insights.ts` and is unit-tested.

## Layout

```
src/app/            routes (Expo Router)
  _layout.tsx       Stack with onboarding / app guards
  onboarding.tsx    5-step onboarding
  paywall.tsx       annual / monthly paywall (modal)
  protein.tsx       protein guide: gap filler, foods, meal ideas (modal)
  report.tsx        doctor report preview + PDF export (modal)
  workout.tsx       guided workout player (full-screen)
  day.tsx           edit / fill in a day (modal)
  settings.tsx      settings, backup, delete (modal)
  (tabs)/           Today · Progress · Move · Plan
src/lib/            pure logic + tests (no React); protein.ts = food data + meal ideas
src/state/store.tsx local storage (AsyncStorage) + premium flag + reminder settings
src/state/notifications.ts, ReminderSync.tsx  schedule local notifications from lib/reminders.ts
src/state/healthCache.ts  Apple Health data file in Library/Caches (excluded from backups)
src/ui/             theme, components, keep-zone chart (react-native-svg)
```

## Run

```bash
npm install
npm test              # logic tests (node --test)
npm run typecheck
npx expo lint
```

**Web preview / quick UI check:** `npx expo start --web`. Apple Health, notifications and PDF export don't run on the web.

**On an iPhone (Mac with Xcode):** plug in the phone and run `npx expo run:ios --device` — it builds with Xcode, signed with team `6A9S9J8CGX` (see LAUNCH.md step 3). Without a Mac, build in Expo's cloud instead:

```bash
npx eas-cli@latest login
npx eas-cli@latest build --profile development --platform ios
```

Install the build from the link EAS gives you, then start the dev server and open the app:

```bash
npx expo start --dev-client
```

Expo Go still opens the app, but with Apple Health switched off (the Settings card explains why).

**App icon:** iOS uses the Icon Composer bundle `assets/steady.icon` (layers `line.svg` + `zone.svg` on a green gradient, so iOS 26 can render light, dark, tinted and clear styles). Flat PNGs in `assets/images/` cover Android (adaptive foreground/background/monochrome), the web favicon and the splash logo.

The bundle ID is `com.gabby.steady` (iOS and Android, in `app.json`). It can't change once the app is on the App Store.

**Going live:** follow [LAUNCH.md](LAUNCH.md) — App ID, subscriptions and the first iPhone build, step by step.

## Payments (StoreKit)

Steady+ is sold as two auto-renewing App Store subscriptions, handled directly with Apple's StoreKit 2 through `expo-iap` — no third-party service or server. StoreKit signs every transaction and iOS verifies it on the device.

| Mode | When | What happens |
| --- | --- | --- |
| Live | The iPhone app (development, TestFlight or App Store build) | Real App Store prices and purchases, restore, Manage subscription; Steady+ follows the active subscriptions StoreKit reports, re-checked on every return to the app (renewals, expiry, refunds) |
| Preview | Web preview and Expo Go (no StoreKit) | US list prices; "buying" unlocks Steady+ on the device only, labelled as preview |

Products (App Store Connect → Subscriptions, group **Steady+**): `steady_plus_annual` ($49.99/year, 1-week free trial) and `steady_plus_monthly` ($9.99/month). Setup steps are in [LAUNCH.md](LAUNCH.md).

Code: `src/lib/subscription.ts` (pure, tested: product IDs, plan wording, trial text, savings, active-subscription check), `src/state/purchases.ts` (StoreKit calls), `src/state/PurchasesSync.tsx` (keeps Steady+ in sync), `src/app/paywall.tsx`, `src/ui/SubscriptionCard.tsx`.

## Next steps
1. **Before submission**: subscriptions in App Store Connect, public Privacy/Terms pages, a development build tested on an iPhone, then `eas build --profile production` and `eas submit` (see LAUNCH.md).
2. **Apple Health extras**: write Steady weigh-ins back to Health; Health Connect on Android.
3. **Automatic iCloud backup** of the user's own entries (today backups are manual; Health data must stay out).
4. **Android release**: Google Play Billing products (expo-iap supports them), then Play Store listing.
