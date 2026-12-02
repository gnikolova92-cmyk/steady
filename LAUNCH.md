# Launch guide: from this repo to Steady on your iPhone

Three steps. Steps 1 and 2 happen in the browser; step 3 runs on your Mac with Xcode, the same way Maple's Nook is built.

Apple's menus change from time to time; if a label below doesn't match exactly, look for the closest equivalent.

---

## Step 1 — App ID and App Store Connect record

### 1a. Bundle ID

Steady's bundle ID is **`com.gabby.steady`** — already set in `app.json` for iOS and Android. It can't change once the app is on the App Store.

### 1b. Register the ID with HealthKit

[developer.apple.com](https://developer.apple.com/account) → **Certificates, IDs & Profiles** → **Identifiers** → **+** → **App IDs** → **App**:

- Description: `Steady`
- Bundle ID: **Explicit**, `com.gabby.steady`
- Capabilities: tick **HealthKit** (In-App Purchase is included automatically)

(EAS can also register the ID during the first build, but registering it yourself makes sure HealthKit is on.)

### 1c. Create the app in App Store Connect

[appstoreconnect.apple.com](https://appstoreconnect.apple.com) → **Apps** → **+** → **New App**:

| Field | Value |
| --- | --- |
| Platform | iOS |
| Name | `Steady: GLP-1 Maintenance` (if taken: `Steady – GLP-1 Maintenance`) |
| Primary language | English (U.S.) |
| Bundle ID | `com.gabby.steady` |
| SKU | `steady-ios-1` (any internal code) |
| User access | Full access |

The rest of the listing (description, keywords, screenshots, privacy answers) is in the **App Store listing** doc and `store/` — it can be filled in later, before submission.

---

## Step 2 — Subscriptions

### 2a. Paid Apps agreement (do this first)

App Store Connect → **Business** (Agreements, Tax, and Banking): accept the **Paid Applications** agreement, add a bank account and complete the tax forms. Until its status is **Active**, subscriptions won't load in the app — not even in sandbox.

### 2b. Create the two subscriptions

Your app → **Monetization → Subscriptions** → create a subscription group named **Steady+** (group display name `Steady+`), then add:

| | Annual | Monthly |
| --- | --- | --- |
| Reference name | Steady+ Annual | Steady+ Monthly |
| Product ID | `steady_plus_annual` | `steady_plus_monthly` |
| Duration | 1 year | 1 month |
| Price (US) | $49.99 | $9.99 |
| Introductory offer | **Free, 1 week**, all countries | none |
| Display name | Steady+ Annual | Steady+ Monthly |
| Description (max 45 characters) | Regain alerts, plans, workouts & reports | Regain alerts, plans, workouts & reports |
| Review screenshot | `store/review/paywall-1320x2868.png` | same |
| Review notes | see below | see below |

Product IDs must match exactly — the app looks for these, and IDs can't be reused once created.

Review notes, annual: *Steady+ Annual, auto-renewing yearly subscription with a 1-week free trial. Unlocks early regain alerts, the weekly Keep Plan, all strength workouts and meal ideas, the doctor report PDF, taper insights and full history. Purchase from the paywall shown in the screenshot (after onboarding, or Settings → See Steady+). Restore Purchases is on the paywall and in Settings → Subscription.*

Review notes, monthly: the same, with *Steady+ Monthly, auto-renewing monthly subscription* and no free trial.

Subscriptions are handled directly by Apple's StoreKit — no In-App Purchase key, server or third-party service needed.

### 2c. Privacy Policy and Terms pages

The pages are already published (sources in `store/legal/`), and the app links to them by default — no build settings needed:

- Privacy Policy: https://claude.ai/artifact/QkDbZV3kQoyY3Ng4xq5V4k
- Terms of Use: https://claude.ai/artifact/3pv1Jk27XDoGTaG4fND5fD

Before you use them: (1) ask Claude to fill in the highlighted [placeholders] — publisher name, contact email, address, governing law, effective date; (2) open each page → **Share** → turn on the **public link**, so anyone (and Apple) can open it. Use the Privacy URL on the App Store Connect app record. If you later move the pages to your own website, set `EXPO_PUBLIC_PRIVACY_URL` / `EXPO_PUBLIC_TERMS_URL` as EAS environment variables (`npx eas-cli@latest env:create`) to the new addresses.

---

## Step 3 — Run Steady on your iPhone (Mac + Xcode, like Maple's Nook)

Same setup as Maple's Nook: your Mac builds the app with Xcode, signed with your team `6A9S9J8CGX` (already set in `app.json`). No Expo account or cloud build needed.

### 3a. One-time setup on the Mac

You already have Xcode and your Apple account in **Xcode → Settings → Accounts**. Steady also needs Node.js and CocoaPods:

```bash
brew install node cocoapods
```

(No Homebrew? Install Node from [nodejs.org](https://nodejs.org) and CocoaPods with `sudo gem install cocoapods`.)

### 3b. Get the code

```bash
git clone https://github.com/gnikolova92-cmyk/steady.git
```

```bash
cd steady
```

```bash
npm install
```

### 3c. Build and install on your iPhone

Plug in your iPhone (unlocked, "Trust this computer" → Trust), then:

```bash
npx expo run:ios --device
```

Pick your iPhone from the list. This generates the Xcode project (`ios/`, not committed — it's regenerated from `app.json`), installs CocoaPods, builds with Xcode using automatic signing, installs Steady on the phone and starts the dev server. The first build takes 5–15 minutes; later ones are faster.

If iOS says the developer isn't trusted, or asks for Developer Mode: **Settings → Privacy & Security → Developer Mode** → on, restart, then run the command again.

After the first build, `npx expo start --dev-client` is enough to reopen the app with your latest code (same Wi-Fi as the Mac).

**Prefer working in Xcode?** After `npx expo run:ios --device` (or `npx expo prebuild --platform ios`), open `ios/Steady.xcworkspace` — the **.xcworkspace**, not the .xcodeproj — and press Run.

### 3d. TestFlight (same as Maple's Nook)

```bash
npx expo prebuild --platform ios --clean
```

Open `ios/Steady.xcworkspace` in Xcode → set the destination to **Any iOS Device** → **Product → Archive** → **Distribute App → App Store Connect → Upload**. When it finishes processing, install it from the TestFlight app. Archive builds include the app's code, so they run without the dev server.

Before each new upload, raise the build number: in `app.json`, add or increase `"buildNumber"` under `ios` (for example `"1"`, then `"2"`), then run the prebuild command again.

### 3e. Sandbox tester for purchases

App Store Connect → **Users and Access → Sandbox** → add a tester with an email address that is **not** an existing Apple ID. On the iPhone: **Settings → App Store → Sandbox Account** → sign in with it. Sandbox purchases are free; a "week" of free trial lasts about 3 minutes and a "year" about an hour.

### No Mac available? (alternative)

Expo can build in the cloud instead: create an account at expo.dev, then run `npx eas-cli@latest login`, `npx eas-cli@latest init`, `npx eas-cli@latest device:create` and `npx eas-cli@latest build --profile development --platform ios`, and install from the link it gives you.

---

## What to test on the iPhone

- [ ] Onboarding, check-in, protein guide, workouts (chime and vibration when a rest ends; screen stays on)
- [ ] Apple Health: Settings → connect → permission sheet → weights, steps and sleep appear
- [ ] Reminders: turn on the evening nudge, wait or change the phone's time
- [ ] Paywall shows real prices → buy the annual trial with the sandbox tester → Steady+ unlocks
- [ ] Delete and reinstall → Restore purchases → Steady+ comes back
- [ ] Doctor report → Share PDF; weekly recap → Share image
- [ ] Backup → save to Files → Delete all data → restore from the file
- [ ] Dark mode (Control Center) and large text (Settings → Display & Brightness → Text Size)

Anything odd: describe what you did and what you saw, and send a screenshot.

After testing: `eas build --profile production` → `eas submit` → TestFlight → App Review.
