const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const RAW = path.join(__dirname, '../screenshots/raw');
const OUT = path.join(__dirname, '../screenshots/iphone-6.9');
const slides = [
  ['1-progress', 'Keep the weight<br>you worked for', 'Your keep zone, at a glance'],
  ['2-today', 'Spot regain early', 'While small changes still fix it'],
  ['3-protein', 'Hit your protein', 'Without counting every bite'],
  ['4-workout', '20-minute workouts<br>at home', 'Strength that protects your muscle'],
  ['5-report', 'A clear summary<br>for your doctor', 'Weight, appetite and every dose change'],
  ['6-plan', 'A fresh plan<br>every Monday', 'Protein, strength and one focus'],
];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1320, height: 2868 }, deviceScaleFactor: 1 });
  for (const [name, title, sub] of slides) {
    if (process.env.ONLY && process.env.ONLY !== name) continue;
    const img = 'data:image/png;base64,' + fs.readFileSync(`${RAW}/${name}.png`).toString('base64');
    await p.setContent(`<!doctype html><html><head><style>
      html,body{margin:0;width:1320px;height:2868px;overflow:hidden}
      body{background:linear-gradient(180deg,#3D8A6E 0%,#2F6B57 45%,#22574A 100%);font-family:'Inter Display','Inter',sans-serif;position:relative}
      .cap{position:absolute;top:150px;left:0;right:0;text-align:center;color:#fff}
      h1{margin:0;font-weight:800;font-size:112px;line-height:1.05;letter-spacing:-2.5px}
      p{margin:30px 0 0;font-family:'Inter',sans-serif;font-weight:500;font-size:50px;color:#CFE6DA}
      .phone{position:absolute;left:50%;transform:translateX(-50%);top:${title.includes('<br>') ? 640 : 520}px;width:960px;padding:22px;border-radius:128px;background:#141A18;box-shadow:0 40px 120px rgba(0,0,0,.35)}
      .screen{width:960px;border-radius:106px;overflow:hidden;background:#F6F4EF;padding-top:64px}.phone img{display:block;width:960px}
    </style></head><body><div class="cap"><h1>${title}</h1><p>${sub}</p></div><div class="phone"><div class="screen"><img src="${img}"></div></div></body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: `${OUT}/${name}.png` });
    console.log('composed', name);
  }
  await b.close();
})();
