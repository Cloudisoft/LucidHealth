// Exports the cleaned photos (see scripts/clean-photos.py) as responsive WebP files.
// Usage: python3 scripts/clean-photos.py <pdf images> <clean dir> && node scripts/prepare-photos.mjs <clean dir>
import sharp from 'sharp'
import path from 'node:path'
import fs from 'node:fs'

const src = process.argv[2]
const out = path.resolve('public/img')
fs.mkdirSync(out, { recursive: true })
for (const f of fs.readdirSync(src).filter((n) => n.endsWith('.jpg'))) {
  const name = f.replace(/\.jpg$/, '')
  for (const w of [1600, 900]) {
    await sharp(path.join(src, f)).resize({ width: w }).webp({ quality: w > 1000 ? 76 : 72 }).toFile(path.join(out, `${name}-${w}.webp`))
  }
  console.log('wrote', name)
}
