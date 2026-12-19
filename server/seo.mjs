// Per-route <head> metadata, structured data (JSON-LD) and crawlable HTML.
// Crawlers and answer engines that don't run JavaScript still get each page's
// title, description, OG image, FAQ and contact details. Source: src/content/seo.json.
import { readFileSync } from 'node:fs';

const seo = JSON.parse(readFileSync(new URL('../src/content/seo.json', import.meta.url), 'utf8'));
export const ROUTE_PATHS = Object.keys(seo.routes);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ORG = {
  email: 'info@lucidaccuracy.com',
  phone: '+1-307-999-9564',
  parent: 'LucidAccuracy',
  parentUrl: 'https://lucidaccuracy.com',
  offices: [
    { locality: 'Sacramento', region: 'CA', street: '1401 21st St, Ste R', postal: '95811' },
    { locality: 'Glastonbury', region: 'CT', street: '2389 Main St, Ste 100', postal: '06033' },
    { locality: 'Canton', region: 'OH', street: '6545 Market Ave North, Ste 100', postal: '44721' },
  ],
};

const SERVICES = [
  'Eligibility & benefits verification', 'Prior authorization', 'Provider credentialing', 'Front desk support',
  'Medical coding (CPT, ICD-10, HCPCS)', 'Claim preparation', 'Claim submission & tracking',
  'Payment posting (ERA / EOB)', 'Denial management & appeals', 'AR follow-up & recovery', 'Patient billing',
  'Motor vehicle accident billing', 'Workers’ compensation billing', 'Reporting & analytics', 'Billing & RCM audits',
];

const NAV = [
  ['/services', 'Services'], ['/revenue-cycle', 'Revenue cycle'], ['/specialties', 'Specialties'],
  ['/accident-injury-billing', 'Accident & injury billing'], ['/about', 'About'], ['/contact', 'Contact'],
  ['/privacy', 'Privacy policy'], ['/terms', 'Terms of use'], ['/compliance', 'Compliance'],
];

const FAQ_PATHS = new Set(['/', '/about']);

function jsonLd(path, r, site) {
  const url = `${site}${path === '/' ? '/' : path}`;
  const org = {
    '@type': 'Organization',
    '@id': `${site}/#organization`,
    name: 'Lucid Health',
    url: `${site}/`,
    logo: `${site}/icon-512.png`,
    email: ORG.email,
    telephone: ORG.phone,
    description: seo.routes['/'].summary,
    parentOrganization: {
      '@type': 'Organization',
      name: ORG.parent,
      url: ORG.parentUrl,
      address: ORG.offices.map((o) => ({ '@type': 'PostalAddress', streetAddress: o.street, addressLocality: o.locality, addressRegion: o.region, postalCode: o.postal, addressCountry: 'US' })),
    },
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: ORG.email, telephone: ORG.phone, areaServed: 'US', availableLanguage: 'English' },
  };
  const service = {
    '@type': 'ProfessionalService',
    '@id': `${site}/#service`,
    name: 'Lucid Health',
    url: `${site}/`,
    image: `${site}/og/home.jpg`,
    email: ORG.email,
    telephone: ORG.phone,
    areaServed: { '@type': 'Country', name: 'United States' },
    provider: { '@id': `${site}/#organization` },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Medical billing and revenue cycle management services',
      itemListElement: SERVICES.map((name) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name, serviceType: name, areaServed: 'US' } })),
    },
  };
  const website = { '@type': 'WebSite', '@id': `${site}/#website`, url: `${site}/`, name: 'Lucid Health', publisher: { '@id': `${site}/#organization` }, inLanguage: 'en-US' };
  const crumbs = [{ name: 'Home', path: '/' }];
  if (path.startsWith('/specialties/')) crumbs.push({ name: 'Specialties', path: '/specialties' });
  if (path !== '/') crumbs.push({ name: r.crumb, path });
  const page = {
    '@type': path === '/contact' ? 'ContactPage' : path === '/about' ? 'AboutPage' : 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: r.title,
    description: r.description,
    isPartOf: { '@id': `${site}/#website` },
    about: { '@id': `${site}/#organization` },
    primaryImageOfPage: `${site}/og/${r.og}.jpg`,
    inLanguage: 'en-US',
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: `${site}${c.path === '/' ? '/' : c.path}` })),
    },
  };
  const graph = [org, service, website, page];
  if (FAQ_PATHS.has(path)) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: seo.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

/** Plain HTML for crawlers; React replaces it on load. */
function body(path, r) {
  const faq = FAQ_PATHS.has(path)
    ? `<section><h2>Frequently asked questions</h2>${seo.faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}</section>`
    : '';
  const services = path === '/' || path === '/services' ? `<section><h2>Services</h2><ul>${SERVICES.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></section>` : '';
  return `<div class="ssr"><header><a href="/">Lucid Health</a><nav>${NAV.map(([h, l]) => `<a href="${h}">${esc(l)}</a>`).join(' · ')}</nav></header>`
    + `<main><h1>${esc(r.h1)}</h1><p>${esc(r.summary)}</p>${services}${faq}`
    + `<p><a href="/contact">Request a billing audit</a></p></main>`
    + `<footer><p>Lucid Health is part of <a href="${ORG.parentUrl}">${ORG.parent}</a>. Email <a href="mailto:${ORG.email}">${ORG.email}</a> · Phone <a href="tel:+13079999564">+1 307-999-9564</a> · We reply within 24–48 hours.</p></footer></div>`;
}

const cache = new Map();

/** index.html with this route's metadata, structured data and crawlable content. */
export function renderPage(template, path, site) {
  const key = `${path}|${site}`;
  if (cache.has(key)) return cache.get(key);
  if (cache.size > 200) cache.clear();
  const r = seo.routes[path] ?? { ...seo.routes['/'], title: 'Page not found | Lucid Health', description: 'This page does not exist.', h1: 'Page not found', summary: 'The page you’re looking for doesn’t exist or has moved.' };
  const url = `${site}${path}`;
  const img = `${site}/og/${r.og}.jpg`;
  const head = [
    `<title>${esc(r.title)}</title>`,
    `<meta name="description" content="${esc(r.description)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta name="robots" content="${seo.routes[path] ? 'index, follow, max-image-preview:large' : 'noindex'}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Lucid Health" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:title" content="${esc(r.title)}" />`,
    `<meta property="og:description" content="${esc(r.description)}" />`,
    `<meta property="og:image" content="${esc(img)}" />`,
    `<meta property="og:image:type" content="image/jpeg" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(`Lucid Health: ${r.h1}`)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(r.title)}" />`,
    `<meta name="twitter:description" content="${esc(r.description)}" />`,
    `<meta name="twitter:image" content="${esc(img)}" />`,
    `<script type="application/ld+json">${jsonLd(path, r, site)}</script>`,
  ].join('\n    ');
  const html = String(template)
    .replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, head)
    .replace('<div id="root"></div>', `<div id="root">${body(path, r)}</div>`);
  cache.set(key, html);
  return html;
}
