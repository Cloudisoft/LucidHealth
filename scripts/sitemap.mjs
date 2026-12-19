// Writes dist/robots.txt and (when the public URL is known) dist/sitemap.xml.
// URL source: SITE_URL, else Railway's RAILWAY_PUBLIC_DOMAIN.
import { writeFileSync } from 'node:fs';

const site = (process.env.SITE_URL || (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : '')).replace(/\/$/, '');
const pages = [
  ['/', 1.0], ['/services', 0.9], ['/revenue-cycle', 0.8], ['/accident-injury-billing', 0.9], ['/specialties', 0.8],
  ['/specialties/physical-therapy', 0.8], ['/specialties/chiropractic', 0.8], ['/specialties/pain-management', 0.8],
  ['/about', 0.7], ['/contact', 0.9], ['/privacy', 0.3], ['/terms', 0.3], ['/compliance', 0.4],
];
let robots = 'User-agent: *\nAllow: /\n';
if (site) {
  const now = new Date().toISOString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map(([p, pr]) => `  <url><loc>${site}${p}</loc><lastmod>${now}</lastmod><priority>${pr.toFixed(1)}</priority></url>`)
    .join('\n')}\n</urlset>\n`;
  writeFileSync('dist/sitemap.xml', xml);
  robots += `\nSitemap: ${site}/sitemap.xml\n`;
  console.log(`[sitemap] ${pages.length} URLs for ${site}`);
} else {
  console.log('[sitemap] SITE_URL not set: sitemap skipped');
}
writeFileSync('dist/robots.txt', robots);
