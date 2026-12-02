# App Store assets

`screenshots/iphone-6.9/` — the six App Store screenshots, 1320 × 2868 px (6.9-inch iPhone, portrait, no transparency). App Store Connect scales them down for smaller iPhones.

| File | Headline |
| --- | --- |
| 1-progress.png | Keep the weight you worked for |
| 2-today.png | Spot regain early |
| 3-protein.png | Hit your protein |
| 4-workout.png | 20-minute workouts at home |
| 5-report.png | A clear summary for your doctor |
| 6-plan.png | A fresh plan every Monday |

All data shown is invented sample data.

## Regenerating after UI changes

The screens are captured from the web build with sample data, then framed with a headline.

```bash
npx expo export --platform web
npx serve -s dist -l 8081        # in a second terminal
node store/scripts/capture.js    # → store/screenshots/raw/
node store/scripts/compose.js    # → store/screenshots/iphone-6.9/
```

Needs Playwright with Chromium and the Inter font installed. The web build hides one web-only note on the doctor-report screen (where the iPhone app shows its Share PDF button). Once a development build runs on an iPhone, retake the raw screens there for a pixel-exact match.
