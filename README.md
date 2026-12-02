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

**On an iPhone (needs a free Expo account and an Apple Developer account):** the app uses Apple Health, which Expo Go can't load, so install a development build once:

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

The iOS bundle identifier is a placeholder (`com.steady.glp1` in `app.json`) — change it to your own reverse-domain ID before the first build.

**Going live:** follow [LAUNCH.md](LAUNCH.md) — App ID, subscriptions, RevenueCat and the first iPhone build, step by step.

## Payments (RevenueCat)

Steady+ is sold as two auto-renewing subscriptions through RevenueCat (`react-native-purchases` v11: v12 supports only Swift Package Manager on iOS, and the Apple Health library still needs CocoaPods).

| Mode | When | What happens |
| --- | --- | --- |
| Live | iPhone/Android app with `EXPO_PUBLIC_REVENUECAT_*_KEY` set | Real App Store purchases, restore, Manage subscription; Steady+ follows the `steady_plus` entitlement, including renewals, expiry and refunds |
| Preview | Web preview, or no key set | US list prices; "buying" unlocks Steady+ on the device only, labelled as preview |

**One-time setup** (needs an Apple Developer account):

1. **App Store Connect:** create the app with your bundle ID. Add a subscription group "Steady+" with `steady_plus_annual` ($49.99/year, introductory offer: free for 1 week) and `steady_plus_monthly` ($9.99/month). Sign the Paid Apps agreement and add tax and banking details, or products won't load.
2. **RevenueCat:** create a project and an App Store app, and upload an In-App Purchase key from App Store Connect. Import the two products. Create the entitlement `steady_plus` with both products attached, and a default offering with `$rc_annual` and `$rc_monthly` packages.
3. **Keys:** copy the public iOS SDK key into `.env` (see `.env.example`) and into EAS:
   ```bash
   npx eas-cli@latest env:create --name EXPO_PUBLIC_REVENUECAT_IOS_KEY --value <key> --environment development --environment production --visibility plaintext
   ```
   Do the same for `EXPO_PUBLIC_PRIVACY_URL` and `EXPO_PUBLIC_TERMS_URL` once the pages are published. The paywall hides the Privacy link until the URL is set; Terms falls back to Apple's standard licence.
4. **Test:** build a development build, sign in with a Sandbox Apple ID on the iPhone (Settings → App Store → Sandbox Account), buy, then check restore, cancel and expiry. Sandbox renewals run fast (a year lasts about an hour). In Expo Go, a RevenueCat Test Store key gives simulated purchases.

Code: `src/lib/subscription.ts` (pure, tested: plan wording, trial text, savings, entitlement check), `src/state/purchases.ts` (SDK calls), `src/state/PurchasesSync.tsx` (keeps Steady+ in sync), `src/app/paywall.tsx`, `src/ui/SubscriptionCard.tsx`.

## Next steps
1. **Before submission** (needs the Apple Developer account): your own bundle ID in `app.json`, the RevenueCat setup above, published Privacy/Terms URLs, a development build tested on an iPhone, then `eas build --profile production` and `eas submit`.
2. **Apple Health extras**: write Steady weigh-ins back to Health; Health Connect on Android.
3. **Automatic iCloud backup** of the user's own entries (today backups are manual; Health data must stay out).
4. **Android release**: set the main activity's `launchMode` to `singleTop` (RevenueCat recommends it), then Play Store listing.
