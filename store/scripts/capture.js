const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || path.join(__dirname, '../screenshots/raw');
// ONLY=3-protein node store/scripts/capture.js  → retake just that screen
const only = process.env.ONLY;
require('fs').mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 3 });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  const click = t => p.getByText(t, { exact: true }).first().click();
  const tab = t => p.getByRole('tab', { name: new RegExp(t) }).click();
  await p.goto('http://localhost:8081/');
  await p.getByText('Welcome to Steady').waitFor({ timeout: 15000 });
  await p.evaluate(() => {
    const pad = n => String(n).padStart(2, '0');
    const iso = n => { const x = new Date(); x.setDate(x.getDate() - n); return `${x.getFullYear()}-${pad(x.getMonth()+1)}-${pad(x.getDate())}`; };
    // Deterministic gentle noise
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const checkIns = {};
    for (let n = 44; n >= 0; n--) {
      if (n % 11 === 9) continue; // a few missed days, none this week
      const base = 78.2 + Math.sin((44 - n) / 6) * 0.35 + (n < 6 ? (6 - n) * 0.09 : 0);
      const weight = Math.round((base + (rnd() - 0.5) * 0.4) * 10) / 10;
      const late = n < 3;
      checkIns[iso(n)] = {
        date: iso(n), weight: n === 0 ? 78.9 : weight,
        appetite: late ? 4 : (rnd() < 0.7 ? 2 : 3), foodNoise: late ? 3 : (n % 4 === 1 ? 4 : 2), mood: rnd() < 0.6 ? 4 : 3,
        protein: n === 0 ? 55 : (n % 4 === 1 ? 65 : 95 + Math.round(rnd() * 20)),
      };
    }
    const monday = (() => { const x = new Date(); const d = (x.getDay() + 6) % 7; return d; })();
    const workoutLog = [
      { id: 'w1', date: iso(monday), routineId: 'starter' },
      { id: 'w2', date: iso(monday + 3), routineId: 'busy_day' },
      { id: 'w3', date: iso(monday + 5), routineId: 'starter' },
      { id: 'w4', date: iso(monday + 10), routineId: 'busy_day' },
    ];
    localStorage.setItem('steady:v1', JSON.stringify({
      profile: { status: 'stopped', medication: 'semaglutide', lastDoseDate: iso(63), startWeight: 98, currentWeight: 78.9, goalWeight: 78, unit: 'kg', fear: 'regain', proteinTarget: 95, createdAt: iso(60), strengthLevel: 1 },
      checkIns,
      taper: [
        { id: 't1', date: iso(91), dose: '1 mg → 0.5 mg weekly', note: 'Agreed with my doctor' },
        { id: 't2', date: iso(77), dose: '0.5 mg → 0.25 mg weekly', note: '' },
        { id: 't3', date: iso(63), dose: 'Stopped (last 0.25 mg dose)', note: '' },
      ],
      premium: true,
      reminders: { daily: true, hour: 8, minute: 0, weeklyPlan: true, streakSaver: true, asked: true },
      workoutLog,
      healthSync: { enabled: false },
    }));
  });
  const shot = async (name) => { if (only && only !== name) return; await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${name}.png` }); console.log('captured', name); };
  await p.goto('http://localhost:8081/'); await p.getByText('15-second check-in').waitFor();
  await shot('2-today');
  await tab('Progress'); await click('30d'); await shot('1-progress');
  await tab('Today'); await p.getByText(/What to eat for \d+ g more/).click(); await p.getByText(/close your \d+ g gap/).waitFor();
  await p.getByText('Foods', { exact: true }).last().click(); await click('Greek yogurt, plain'); await p.waitForTimeout(4000); await shot('3-protein');
  await p.getByText(/back to Today/).last().click();
  await tab('Plan'); await p.getByText('This week', { exact: true }).waitFor(); await shot('6-plan');
  await click('Open doctor report'); await p.getByText('Weekly averages').waitFor();
  // The web build shows a note where the iPhone app has its "Share PDF" button; hide it for the screenshot.
  await p.evaluate(() => { for (const el of document.querySelectorAll('div')) if (el.childElementCount === 0 && el.textContent === 'PDF export and sharing work in the phone app.') el.style.visibility = 'hidden'; });
  await shot('5-report');
  await p.getByText('Close', { exact: true }).last().click();
  await tab('Move'); await click('Start workout'); await click('Let’s go'); await p.getByText('Exercise 1 of 5').waitFor();
  await p.waitForTimeout(1500); await shot('4-workout');
  console.log('ERRORS:', JSON.stringify(errs));
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
