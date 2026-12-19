// Renders favicons/app icons and the social (Open Graph) image into /public.
// Needs Playwright with Chromium: `npm run generate:og`.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const svg = readFileSync(`${root}public/favicon.svg`);

for (const [name, size] of [['favicon-48.png', 48], ['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
  await sharp(svg, { density: 384 }).resize(size, size).png().toFile(`${root}public/${name}`);
}

const font = (p) => `data:font/woff2;base64,${readFileSync(`${root}node_modules/${p}`).toString('base64')}`;
const dots = Array.from({ length: 900 }, (_, i) => {
  const t = (i / 900) * Math.PI * 2;
  const R = 150, r = 55;
  const cr = R + r * Math.cos(3 * t);
  const x = cr * Math.cos(2 * t), z = cr * Math.sin(2 * t), y = r * Math.sin(3 * t) * 1.15;
  const jitter = () => (Math.random() - 0.5) * 16;
  const px = 975 + x + jitter(), py = 300 + y * 0.9 + z * 0.35 + jitter();
  const o = (0.35 + 0.65 * ((z + 230) / 460)).toFixed(2);
  return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(1 + Math.random() * 1.8).toFixed(2)}" fill="${Math.random() < 0.03 ? '#F26A4B' : Math.random() < 0.4 ? '#8AF3FF' : '#3FD6CF'}" opacity="${o}"/>`;
}).join('');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:P;src:url(${font('@fontsource/poppins/files/poppins-latin-600-normal.woff2')});font-weight:600}
@font-face{font-family:M;src:url(${font('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2')})}
@font-face{font-family:I;src:url(${font('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')});font-weight:100 900}
*{margin:0;box-sizing:border-box} body{width:1200px;height:630px;background:radial-gradient(60% 70% at 75% 45%,rgba(18,163,160,.28),transparent 70%),linear-gradient(160deg,#0b1d36,#071426 60%);color:#EEF4F8;font-family:I;position:relative;overflow:hidden}
.w{position:absolute;left:72px;top:72px;display:flex;align-items:center;gap:16px;font-family:P;font-size:30px;color:#fff}
.e{position:absolute;left:72px;top:240px;font-family:M;font-size:15px;letter-spacing:.28em;color:#3FD6CF;text-transform:uppercase}
h1{position:absolute;left:72px;top:280px;font-family:P;font-weight:600;font-size:60px;line-height:.98;letter-spacing:-.02em;text-transform:uppercase;color:#fff}
h1 span{background:linear-gradient(100deg,#3FD6CF,#8AF3FF);-webkit-background-clip:text;color:transparent}
.f{position:absolute;left:72px;bottom:60px;font-size:20px;color:rgba(238,244,248,.7)}
svg.d{position:absolute;inset:0;filter:drop-shadow(0 0 6px rgba(63,214,207,.6))}
</style></head><body>
<svg class="d" width="1200" height="630">${dots}</svg>
<div class="w"><img src="data:image/svg+xml;base64,${svg.toString('base64')}" width="52" height="52">Lucid Health</div>
<div class="e">Medical billing · Coding · AR recovery · RCM</div>
<h1>Get paid for<br><span>the care you deliver.</span></h1>
<div class="f">Medical billing &amp; revenue cycle management for US healthcare providers</div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: 'networkidle' });
writeFileSync(`${root}public/og-image.png`, await page.screenshot({ type: 'png' }));
await browser.close();
console.log('[og] icons + og-image.png written');
