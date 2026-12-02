// App Store "Header and Search Results" artwork: no text (Apple overlays the
// app name), key art centred so it survives cropping on iPhone and iPad.
// Usage: node store/scripts/header.js [width height name] — defaults make both header sizes.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const RAW = path.join(__dirname, '../screenshots/raw');
const OUT = path.join(__dirname, '../header');
const img = (n) => 'data:image/png;base64,' + fs.readFileSync(`${RAW}/${n}.png`).toString('base64');
const args = process.argv.slice(2);
const sizes = args.length === 3 ? [[+args[0], +args[1], args[2]]] : [[5244, 2950, 'header-5244x2950'], [3840, 1646, 'header-3840x1646']];

const html = (W, H) => {
  const ph = 0.84 * H, pw = ph * (1320 / 2868), side = 0.86;
  const gap = pw * 0.82;
  const phone = (n, x, h, top, z) => `<div class="phone" style="left:${x - (h * 1320 / 2868) / 2}px;top:${top}px;height:${h}px;z-index:${z}"><img src="${img(n)}"></div>`;
  const cx = W / 2;
  return `<!doctype html><html><head><style>
  html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden}
  body{background:radial-gradient(ellipse at 50% 20%,#4A9A7C 0%,rgba(74,154,124,0) 60%),linear-gradient(180deg,#3D8A6E 0%,#2F6B57 50%,#1E4F42 100%);position:relative}
  .band{position:absolute;left:-2%;right:-2%;top:${0.52 * H}px;height:${0.2 * H}px;border-radius:${0.1 * H}px;background:rgba(246,244,239,.16)}
  svg{position:absolute;inset:0}
  .phone{position:absolute;padding:${ph * 0.012}px;border-radius:${ph * 0.075}px;background:#141A18;box-shadow:0 ${H * 0.03}px ${H * 0.08}px rgba(0,0,0,.38)}
  .phone img{display:block;height:100%;border-radius:${ph * 0.064}px}
  </style></head><body>
  <div class="band"></div>
  <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <path d="M ${-0.02 * W} ${0.1 * H} C ${0.12 * W} ${0.1 * H}, ${0.16 * W} ${0.62 * H}, ${0.3 * W} ${0.62 * H} L ${0.9 * W} ${0.62 * H}" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="${0.028 * H}" stroke-linecap="round"/>
    <circle cx="${0.9 * W}" cy="${0.62 * H}" r="${0.034 * H}" fill="#E9B949"/>
  </svg>
  ${phone('2-today', cx - gap, ph * side, H * 0.12, 1)}
  ${phone('3-protein', cx + gap, ph * side, H * 0.12, 1)}
  ${phone('1-progress', cx, ph, H * 0.06, 2)}
  </body></html>`;
};

(async () => {
  const b = await chromium.launch();
  for (const [w, h, name] of sizes) {
    const p = await b.newPage({ viewport: { width: w / 2, height: h / 2 }, deviceScaleFactor: 2 });
    await p.setContent(html(w / 2, h / 2));
    await p.screenshot({ path: `${OUT}/${name}.png` });
    await p.close();
    console.log('made', name);
  }
  await b.close();
})();
