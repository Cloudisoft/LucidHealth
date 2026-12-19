// Renders the motion film frame by frame and encodes it with ffmpeg.
//   npx vite build --config vite.film.config.ts
//   node scripts/render-film.mjs                      → public/media/lucid-health-film*.mp4 + poster
//   node scripts/render-film.mjs --stills 2,6,10      → stills only, for review
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright') // global install is fine (NODE_PATH)
import { spawn } from 'node:child_process'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve('.film-dist')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png' }
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'))
  if (!p.startsWith(root) || !fs.existsSync(p)) { res.writeHead(404); return res.end() }
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' })
  fs.createReadStream(p).pipe(res)
}).listen(0)
const url = `http://localhost:${server.address().port}/?capture${process.env.FILM_QS || ''}`

const args = process.argv.slice(2)
const stillsArg = args.includes('--stills') ? args[args.indexOf('--stills') + 1] : null
const FPS = Number(process.env.FPS || 30)
const outDir = path.resolve(stillsArg ? process.env.STILLS_DIR || '.film-stills' : 'public/media')
fs.mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
page.on('pageerror', (e) => console.error('page error:', e.message))
await page.goto(url)
await page.evaluate(() => window.filmReady)
const duration = await page.evaluate(() => window.FILM_DURATION)

const frame = async (t) => { await page.evaluate((t) => window.renderFrame(t), t); return page.screenshot({ type: 'jpeg', quality: 93 }) }

if (stillsArg) {
  for (const t of stillsArg.split(',').map(Number)) {
    fs.writeFileSync(path.join(outDir, `still-${t.toFixed(1)}.jpg`), await frame(t))
    console.log('still', t)
  }
} else {
  // lossless-ish master in a temp folder, then web encodes (H.264 for Safari/Chrome/Edge, VP9 WebM fallback)
  const master = path.join(fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'film-')), 'master.mp4')
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-an', master], { stdio: ['pipe', 'inherit', 'inherit'] })
  const total = Math.round(duration * FPS)
  const t0 = Date.now()
  for (let i = 0; i < total; i++) {
    const buf = await frame(i / FPS)
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r))
    if (i % 30 === 0) console.log(`frame ${i}/${total}  ${((Date.now() - t0) / 1000).toFixed(0)}s`)
  }
  ff.stdin.end()
  await new Promise((r) => ff.on('close', r))
  fs.writeFileSync(path.join(outDir, 'lucid-health-film-poster.jpg'), await frame(28))
  const run = (a) => new Promise((r) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', master, ...a], { stdio: 'inherit' }).on('close', r))
  const h264 = ['-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an']
  const vp9 = ['-c:v', 'libvpx-vp9', '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '3', '-pix_fmt', 'yuv420p', '-an']
  await run(['-vf', 'scale=1600:-2', ...h264, '-crf', '25', path.join(outDir, 'lucid-health-film.mp4')])
  await run(['-vf', 'scale=960:-2', ...h264, '-crf', '24', path.join(outDir, 'lucid-health-film-960.mp4')])
  await run(['-vf', 'scale=1600:-2', ...vp9, '-crf', '36', path.join(outDir, 'lucid-health-film.webm')])
  await run(['-vf', 'scale=960:-2', ...vp9, '-crf', '38', path.join(outDir, 'lucid-health-film-960.webm')])
  console.log('done', master)
}
await browser.close()
server.close()
