# Launch guide: from this repo to Steady on your iPhone

Three steps. Steps 1 and 2 happen in the browser; step 3 runs on your own computer (Mac, Windows or Linux — the iOS build itself runs in Expo's cloud, so no Xcode is needed).

Apple's and RevenueCat's menus change from time to time; if a label below doesn't match exactly, look for the closest equivalent.

---

## Step 1 — App ID and App Store Connect record

### 1a. Choose the bundle ID

A reverse-domain ID that is yours and never changes after launch, for example `com.yourname.steady` or `com.yourcompany.steady`: lowercase letters, numbers, dots and hyphens.

Put it in `app.json` in **both** places (or ask Claude to do it):

```json
"ios": { "bundleIdentifier": "com.yourname.steady" },
"android": { "package": "com.yourname.steady" }
```

### 1b. Register the ID with HealthKit

[developer.apple.com](https://developer.apple.com/account) → **Certificates, IDs & Profiles** → **Identifiers** → **+** → **App IDs** → **App**:

- Description: `Steady`
- Bundle ID: **Explicit**, your ID from 1a
- Capabilities: tick **HealthKit** (In-App Purchase is included automatically)

(EAS can also register the ID during the first build, but registering it yourself makes sure HealthKit is on.)

### 1c. Create the app in App Store Connect

[appstoreconnect.apple.com](https://appstoreconnect.apple.com) → **Apps** → **+** → **New App**:

| Field | Value |
| --- | --- |
| Platform | iOS |
| Name | `Steady: GLP-1 Maintenance` (if taken: `Steady – GLP-1 Maintenance`) |
| Primary language | English (U.S.) |
| Bundle ID | the one from 1a |
| SKU | `steady-ios-1` (any internal code) |
| User access | Full access |

The rest of the listing (description, keywords, screenshots, privacy answers) is in the **App Store listing** doc and `store/` — it can be filled in later, before submission.

---

## Step 2 — Subscriptions and RevenueCat

### 2a. Paid Apps agreement (do this first)

App Store Connect → **Business** (Agreements, Tax, and Banking): accept the **Paid Applications** agreement, add a bank account and complete the tax forms. Until its status is **Active**, subscriptions won't load in the app — not even in sandbox.

### 2b. Create the two subscriptions

Your app → **Monetization → Subscriptions** → create a subscription group named **Steady+**, then add:

| | Annual | Monthly |
| --- | --- | --- |
| Reference name | Steady+ Annual | Steady+ Monthly |
| Product ID | `steady_plus_annual` | `steady_plus_monthly` |
| Duration | 1 year | 1 month |
| Price (US) | $49.99 | $9.99 |
| Introductory offer | **Free trial, 1 week**, all territories | none |
| Display name | Steady+ Annual | Steady+ Monthly |
| Description | All Steady+ features, billed yearly | All Steady+ features, billed monthly |
| Review screenshot | `store/review/paywall-1320x2868.png` | same |

Product IDs must match exactly — the app and RevenueCat look for these.

### 2c. In-App Purchase key for RevenueCat

App Store Connect → **Users and Access → Integrations → In-App Purchase** → generate a key. Download the `.p8` file (only possible once) and note the **Key ID** and the **Issuer ID** shown on that page.

### 2d. RevenueCat

At [app.revenuecat.com](https://app.revenuecat.com) (free to start):

1. Create a project **Steady** → add an **App Store** app with your bundle ID → upload the `.p8` key with its Key ID and Issuer ID.
2. **Products** → import `steady_plus_annual` and `steady_plus_monthly`.
3. **Entitlements** → new entitlement with identifier **`steady_plus`** → attach both products.
4. **Offerings** → the **default** offering (make sure it's *current*) → add packages: **Annual** (`$rc_annual`) → `steady_plus_annual`, **Monthly** (`$rc_monthly`) → `steady_plus_monthly`.
5. **Project settings → API keys** → copy the **public iOS key** (starts with `appl_`).

### 2e. Privacy Policy and Terms pages

The pages are already published (sources in `store/legal/`), and the app links to them by default:

- Privacy Policy: https://claude.ai/artifact/QkDbZV3kQoyY3Ng4xq5V4k
- Terms of Use: https://claude.ai/artifact/3pv1Jk27XDoGTaG4fND5fD

Before you use them: (1) ask Claude to fill in the highlighted [placeholders] — publisher name, contact email, address, governing law, effective date; (2) open each page → **Share** → turn on the **public link**, so anyone (and Apple) can open it. Use the Privacy URL on the App Store Connect app record. If you later move the pages to your own website, set `EXPO_PUBLIC_PRIVACY_URL` / `EXPO_PUBLIC_TERMS_URL` (step 3b) to the new addresses.

---

## Step 3 — Development build on your iPhone

### 3a. One-time setup on your computer

Install [Node.js](https://nodejs.org) 20 or newer and [git](https://git-scm.com), and create a free account at [expo.dev](https://expo.dev). Then:

```bash
git clone https://github.com/gnikolova92-cmyk/steady.git
```

```bash
cd steady
```

```bash
npm install
```

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest init
```

`init` links the project to your Expo account and adds a project ID to `app.json` — commit and push that change.

### 3b. Give the build your keys

`.env` files aren't uploaded to Expo's build servers, so store the RevenueCat key as an EAS environment variable (replace the placeholder):

```bash
npx eas-cli@latest env:create --name EXPO_PUBLIC_REVENUECAT_IOS_KEY --value appl_YOUR_KEY --environment development --environment preview --environment production --visibility plaintext
```

The Privacy and Terms links default to the published pages; set `EXPO_PUBLIC_PRIVACY_URL` / `EXPO_PUBLIC_TERMS_URL` the same way only if you move them.

For running the dev server locally, also copy `.env.example` to `.env` and fill in the RevenueCat key.

### 3c. Register your iPhone

```bash
npx eas-cli@latest device:create
```

Open the link it shows on your iPhone and install the profile (Settings → General → VPN & Device Management).

### 3d. Build

```bash
npx eas-cli@latest build --profile development --platform ios
```

When asked, sign in with your Apple Developer account (two-factor code) and let EAS create the certificate and provisioning profile. The build takes about 10–20 minutes in the cloud.

### 3e. Install and run

1. Open the build link from EAS on your iPhone and install Steady.
2. First time only: iPhone **Settings → Privacy & Security → Developer Mode** → on, then restart.
3. On your computer, start the dev server and open Steady on the iPhone (same Wi-Fi; add `--tunnel` if it can't connect):

```bash
npx expo start --dev-client
```

### 3f. Sandbox tester for purchases

App Store Connect → **Users and Access → Sandbox** → add a tester with an email address that is **not** an existing Apple ID. On the iPhone: **Settings → App Store → Sandbox Account** → sign in with it. Sandbox purchases are free, and subscriptions renew fast (a "year" lasts about an hour).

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
