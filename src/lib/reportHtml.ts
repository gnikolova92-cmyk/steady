/**
 * Printable HTML for the doctor report (expo-print turns it into a PDF).
 * Self-contained: inline CSS and an inline SVG chart, no external assets.
 */
import { parseISODate } from './dates.ts';
import { delta, type Report } from './report.ts';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (d: string) => parseISODate(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const short = (d: string) => parseISODate(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const n = (v: number | null, suffix = '') => (v == null ? '—' : `${v}${suffix}`);

function weightChart(r: Report): string {
  const pts = r.weeks.filter((w) => w.weight != null);
  if (pts.length < 2) return '';
  const W = 640;
  const H = 180;
  const L = 44;
  const R = 12;
  const T = 12;
  const B = 28;
  const vals = pts.map((p) => p.weight as number);
  const min = Math.min(r.keepZone.low, ...vals) - 1;
  const max = Math.max(r.keepZone.high, ...vals) + 1;
  const x = (i: number) => L + (i / (pts.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.weight as number).toFixed(1)}`).join(' ');
  const dots = pts
    .map((p, i) => {
      const v = p.weight as number;
      const out = v < r.keepZone.low || v > r.keepZone.high;
      return `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3.5" fill="${out ? '#B4532A' : '#2F6B57'}"/>`;
    })
    .join('');
  const labels = pts
    .map((p, i) => {
      if (!(i === 0 || i === pts.length - 1 || pts.length <= 8)) return '';
      // Edge labels anchor inward so they stay inside the drawing.
      const anchor = i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle';
      return `<text x="${x(i).toFixed(1)}" y="${H - 8}" font-size="10" text-anchor="${anchor}" fill="#6B7772">${short(p.end)}</text>`;
    })
    .join('');
  return `<svg width="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weekly average weight with keep zone">
  <rect x="${L}" y="${y(r.keepZone.high).toFixed(1)}" width="${W - L - R}" height="${(y(r.keepZone.low) - y(r.keepZone.high)).toFixed(1)}" fill="#CFE6DA"/>
  <text x="${L - 6}" y="${(y(r.keepZone.high) + 4).toFixed(1)}" font-size="10" text-anchor="end" fill="#6B7772">${r.keepZone.high}</text>
  <text x="${L - 6}" y="${(y(r.keepZone.low) + 4).toFixed(1)}" font-size="10" text-anchor="end" fill="#6B7772">${r.keepZone.low}</text>
  <polyline points="${line}" fill="none" stroke="#1D2A26" stroke-width="2"/>
  ${dots}${labels}
</svg>`;
}

export function reportHtml(r: Report): string {
  const u = esc(r.unit);
  const weekRows = r.weeks
    .map(
      (w) => `<tr><td>${short(w.start)} – ${short(w.end)}</td><td>${n(w.weight)}</td><td>${n(w.appetite)}</td><td>${n(w.foodNoise)}</td><td>${n(w.protein, ' g')}</td><td>${w.days}/7</td></tr>`,
    )
    .join('');
  const taperRows = r.taper
    .map(
      (t) => `<tr><td>${short(t.step.date)}</td><td>${esc(t.step.dose)}${t.step.note ? `<div class="note">${esc(t.step.note)}</div>` : ''}</td>
<td>${n(t.before.weight)} → ${n(t.after.weight)} <span class="d">${delta(t.before.weight, t.after.weight) ?? ''}</span></td>
<td>${n(t.before.appetite)} → ${n(t.after.appetite)} <span class="d">${delta(t.before.appetite, t.after.appetite) ?? ''}</span></td>
<td>${n(t.before.foodNoise)} → ${n(t.after.foodNoise)} <span class="d">${delta(t.before.foodNoise, t.after.foodNoise) ?? ''}</span></td>
<td>${t.before.days} / ${t.after.days}</td></tr>`,
    )
    .join('');

  return `<!doctype html>
<html><head><meta charset="utf-8"><title>Weight maintenance summary</title>
<style>
  @page { size: A4; margin: 16mm; }
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #1D2A26; font-size: 11pt; line-height: 1.4; margin: 0; }
  h1 { font-size: 18pt; margin: 0 0 2pt; }
  h2 { font-size: 12pt; margin: 18pt 0 6pt; border-bottom: 1px solid #E4E0D7; padding-bottom: 3pt; }
  .meta { color: #6B7772; font-size: 9.5pt; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8pt; margin-top: 10pt; }
  .tile { border: 1px solid #E4E0D7; border-radius: 6pt; padding: 7pt 9pt; }
  .tile b { display: block; font-size: 13pt; }
  .tile span { color: #6B7772; font-size: 9pt; }
  table { width: 100%; border-collapse: collapse; font-size: 9.5pt; font-variant-numeric: tabular-nums; }
  th, td { text-align: left; padding: 4pt 5pt; border-bottom: 1px solid #EEEAE2; vertical-align: top; }
  th { color: #6B7772; font-weight: 600; }
  .d { color: #6B7772; font-size: 8.5pt; }
  .note { color: #6B7772; font-size: 8.5pt; }
  .fields { display: grid; grid-template-columns: 1fr 1fr; gap: 6pt 18pt; margin-top: 8pt; font-size: 10pt; }
  .fields div { border-bottom: 1px solid #C9C4B8; padding-bottom: 2pt; }
  .foot { margin-top: 18pt; color: #6B7772; font-size: 8.5pt; }
</style></head>
<body>
  <h1>Weight maintenance summary</h1>
  <div class="meta">Self-reported data recorded in the Steady app · ${fmt(r.from)} – ${fmt(r.to)} · generated ${fmt(r.generated)}</div>
  <div class="fields"><div>Name:</div><div>Date of birth:</div></div>

  <h2>Overview</h2>
  <table>
    <tr><th>Medication</th><td>${esc(r.medication)} — ${esc(r.status)}${r.lastDoseDate ? `, last dose ${fmt(r.lastDoseDate)} (${r.daysOff} days ago)` : ''}</td></tr>
    <tr><th>Weight before GLP-1</th><td>${r.startWeight} ${u}</td></tr>
    <tr><th>Latest weight</th><td>${r.latestWeight} ${u} (${r.totalChange > 0 ? '+' : ''}${r.totalChange} ${u} since start)</td></tr>
    <tr><th>Goal / keep zone</th><td>${r.goalWeight} ${u} · keep zone ${r.keepZone.low}–${r.keepZone.high} ${u}</td></tr>
    ${r.avgSteps != null || r.avgSleepHours != null ? `<tr><th>Activity (Apple Health)</th><td>${r.avgSteps != null ? `${r.avgSteps.toLocaleString('en-US')} steps/day` : ''}${r.avgSteps != null && r.avgSleepHours != null ? ' · ' : ''}${r.avgSleepHours != null ? `${r.avgSleepHours} h sleep/night` : ''} (average)</td></tr>` : ''}
  </table>
  <div class="grid">
    <div class="tile"><b>${n(r.inZonePct, '%')}</b><span>of ${r.weighIns} weigh-ins inside keep zone</span></div>
    <div class="tile"><b>${r.proteinDaysHit} / ${r.proteinDaysLogged}</b><span>logged days at protein target (${r.proteinTarget} g)</span></div>
    <div class="tile"><b>${r.strengthSessions}</b><span>strength sessions in ${r.weeks.length} weeks</span></div>
  </div>

  <h2>Weekly averages</h2>
  ${weightChart(r)}
  <table>
    <tr><th>Week</th><th>Weight (${u})</th><th>Appetite 1–5</th><th>Food noise 1–5</th><th>Protein / day</th><th>Days logged</th></tr>
    ${weekRows || '<tr><td colspan="6">No check-ins in this period.</td></tr>'}
  </table>

  ${
    r.taper.length
      ? `<h2>Dose changes (logged by patient)</h2>
  <table>
    <tr><th>Date</th><th>Dose</th><th>Weight</th><th>Appetite</th><th>Food noise</th><th>Days (before / after)</th></tr>
    ${taperRows}
  </table>
  <div class="meta" style="margin-top:4pt">Averages over the 14 days before each change and up to 14 days after it.</div>`
      : ''
  }

  <div class="foot">Appetite and food noise are rated by the patient from 1 (low) to 5 (high). Weights are self-measured at home.
  This summary is for discussion with a clinician and is not a medical record or medical advice.</div>
</body></html>`;
}
