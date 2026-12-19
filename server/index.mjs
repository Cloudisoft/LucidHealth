// Production server for the Lucid Health website (same model as lucidaccuracy.com):
// serves the built single-page app from dist/ and receives the audit / contact
// form at POST /api/contact.
//
// Each submission is
//   1. written to the log (always visible in the Railway dashboard),
//   2. appended to $DATA_DIR/submissions.jsonl when DATA_DIR is set (a Railway volume),
//   3. emailed to $NOTIFY_TO, through Resend's HTTPS API when RESEND_API_KEY is set
//      (works on every Railway plan), otherwise through SMTP when SMTP_HOST, SMTP_USER
//      and SMTP_PASS are set (Railway allows outbound SMTP on the Pro plan only).
//
// The visitor's request never waits on email: once the submission is stored, the
// email is sent in the background, with short timeouts.
//
// Environment: PORT, DATA_DIR, NOTIFY_TO, RESEND_API_KEY, SMTP_HOST, SMTP_PORT, SMTP_USER,
// SMTP_PASS, MAIL_FROM, CANONICAL_HOST.

import express from 'express';
import compression from 'compression';
import nodemailer from 'nodemailer';
import { appendFile, mkdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { renderPage, ROUTE_PATHS } from './seo.mjs';

const root = resolve(new URL('..', import.meta.url).pathname);
const dist = join(root, 'dist');
const port = Number(process.env.PORT || 8080);
const dataDir = process.env.DATA_DIR;
const notifyTo = process.env.NOTIFY_TO;
const canonicalHost = process.env.CANONICAL_HOST; // e.g. lucidhealth.com — redirects www.<host> to it

export const SERVICES = JSON.parse(readFileSync(join(root, 'src/content/contact-services.json'), 'utf8')).map((s) => s.value);

const smtp =
  notifyTo && process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 465),
        secure: Number(process.env.SMTP_PORT || 465) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
      })
    : null;
const resendKey = notifyTo ? process.env.RESEND_API_KEY : undefined;
const mailFrom = process.env.MAIL_FROM || `Lucid Health Website <${process.env.SMTP_USER || 'onboarding@resend.dev'}>`;
const emailOn = Boolean(resendKey || smtp);

/** Send one notification: Resend over HTTPS when configured, else SMTP. */
async function sendMail({ subject, text, html, replyTo }) {
  if (resendKey) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: mailFrom, to: [notifyTo], reply_to: replyTo, subject, text, html }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 300)}`);
    return;
  }
  await smtp.sendMail({ from: mailFrom, to: notifyTo, replyTo, subject, text, html });
}

// ---------- validation (mirrors src/components/ContactForm.tsx) ----------
const clean = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max) : '');
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

export function validate(body) {
  const data = {
    name: clean(body.name, 120),
    email: clean(body.email, 200),
    phone: clean(body.phone, 40),
    company: clean(body.company, 160),
    specialty: clean(body.specialty, 80),
    state: clean(body.state, 60),
    services: (Array.isArray(body.services) ? body.services : [body.services]).map((s) => clean(s, 80)).filter((s) => SERVICES.includes(s)),
    message: typeof body.message === 'string' ? body.message.trim().slice(0, 4000) : '',
    consent: body.consent === true || body.consent === 'on' || body.consent === 'true',
  };
  const errors = {};
  if (data.name.length < 2) errors.name = 'Enter your name.';
  if (!emailOk(data.email)) errors.email = 'Enter an email address like name@practice.com.';
  if (data.phone && !/^[+()\d\s.-]{6,}$/.test(data.phone)) errors.phone = 'Enter a phone number using digits, spaces or +.';
  if (!data.services.length) errors.services = 'Choose at least one area you’re interested in.';
  if (data.message.length < 10) errors.message = 'Tell us a little more: at least 10 characters.';
  if (!data.consent) errors.consent = 'Please agree to the privacy notice so we can reply.';
  return { data, errors };
}

// ---------- simple per-IP rate limit ----------
const hits = new Map();
const limited = (ip) => {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
};
setInterval(() => hits.clear(), 60 * 60 * 1000).unref();

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function deliver(sub) {
  console.log('[contact] submission', JSON.stringify(sub));
  let stored = false;
  if (dataDir) {
    await mkdir(dataDir, { recursive: true });
    await appendFile(join(dataDir, 'submissions.jsonl'), JSON.stringify(sub) + '\n');
    stored = true;
  }
  if (!emailOn) return stored;
  const rows = [
    ['Name', sub.name],
    ['Email', sub.email],
    ['Phone', sub.phone || '—'],
    ['Practice', sub.company || '—'],
    ['Specialty', sub.specialty || '—'],
    ['State', sub.state || '—'],
    ['Interested in', sub.services.join(', ')],
    ['Page', sub.page || '—'],
    ['Received', sub.receivedAt],
    ['Reference', sub.id],
  ];
  const sending = sendMail({
    replyTo: `${sub.name} <${sub.email}>`,
    subject: `New audit request: ${sub.services.join(', ')} — ${sub.name}${sub.company ? `, ${sub.company}` : ''}`,
    text: `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${sub.message}`,
    html: `<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">${rows
      .map(([k, v]) => `<tr><td style="color:#555"><b>${k}</b></td><td>${escape(v)}</td></tr>`)
      .join('')}</table><p style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap">${escape(sub.message)}</p>`,
  }).then(
    () => console.log('[contact] emailed', sub.id),
    (err) => console.error('[contact] email failed', sub.id, err?.message || err),
  );
  // already safely stored: don't make the visitor wait on the mail server
  if (!stored) await sending;
  return true;
}

// ---------- app ----------
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(compression());

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// One canonical host: www.<host> -> <host>.
app.use((req, res, next) => {
  if (canonicalHost && req.hostname === `www.${canonicalHost}`) return res.redirect(301, `https://${canonicalHost}${req.originalUrl}`);
  next();
});

app.post('/api/contact', express.json({ limit: '20kb' }), express.urlencoded({ extended: false, limit: '20kb' }), async (req, res) => {
  const body = req.body || {};
  // Honeypot: real visitors never see or fill this field.
  if (body.website) return res.json({ ok: true, id: randomUUID() });
  if (limited(req.ip)) return res.status(429).json({ ok: false, error: 'Too many requests. Please try again in a few minutes.' });
  const { data, errors } = validate(body);
  if (Object.keys(errors).length) return res.status(422).json({ ok: false, errors });
  const sub = { id: randomUUID(), receivedAt: new Date().toISOString(), page: clean(body.page, 200), ...data };
  try {
    await deliver(sub);
    res.json({ ok: true, id: sub.id });
  } catch (err) {
    console.error('[contact] delivery failed', err);
    // The submission is already in the log; tell the visitor it was received.
    res.json({ ok: true, id: sub.id });
  }
});

app.get('/api/health', (_req, res) => res.json({ ok: true, email: emailOn, storage: Boolean(dataDir) }));
app.all('/api/*splat', (_req, res) => res.status(404).json({ ok: false, error: 'Not found' }));

app.use(
  express.static(dist, {
    index: false,
    setHeaders(res, path) {
      if (/\/assets\//.test(path)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      else if (path.endsWith('.html')) res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      else res.setHeader('Cache-Control', 'public, max-age=3600');
    },
  }),
);

// Single-page app: known routes get index.html with 200, anything else 404 (still rendered by the app).
const ROUTES = new Set(ROUTE_PATHS);
const template = readFileSync(join(dist, 'index.html'), 'utf8');
// absolute URLs for canonical / OG tags: the configured site, else the host that was asked for
const siteFor = (req) => (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
app.get(['/', '/*splat'], (req, res) => {
  const path = req.path.length > 1 ? req.path.replace(/\/+$/, '') : req.path;
  if (path !== req.path && ROUTES.has(path)) return res.redirect(301, path);
  res.status(ROUTES.has(path) ? 200 : 404).type('html').setHeader('Cache-Control', 'public, max-age=0, must-revalidate').send(renderPage(template, ROUTES.has(path) ? path : '/404', siteFor(req)));
});

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  app.listen(port, () => console.log(`Lucid Health listening on ${port} (email ${resendKey ? 'resend' : smtp ? 'smtp' : 'off'}, storage ${dataDir || 'off'})`));
}

export default app;
