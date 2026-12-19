# Lucid Health website

Cinematic 3D marketing site for **Lucid Health** — medical billing, coding, AR recovery and revenue cycle management for US healthcare providers.

The site is one continuous WebGL world: scrolling flies the camera through eleven connected "worlds" (the opening particle structure, the medical visit, the fragmented revenue network, its transformation, the revenue cycle, services, specialties, accident & injury billing, data protection, about, and the audit request). All content is real, semantic HTML layered over the scene, so the site stays readable, accessible and indexable even without WebGL.

Built and hosted the same way as lucidaccuracy.com: a static front end served by a small Node server (`server/index.mjs`) that also receives the contact form, deployed on Railway with a volume for enquiries.

## Commands

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build && npm start
```

`npm run build` type-checks, builds to `dist/` and writes `robots.txt` (+ `sitemap.xml` when `SITE_URL` or Railway's `RAILWAY_PUBLIC_DOMAIN` is known). `npm start` serves `dist/` and the API on `PORT` (default 8080).

`npm run generate:og` re-renders the favicons, app icons and `public/og-image.png` (needs Playwright with Chromium).

## Stack

React 18 · TypeScript · Vite · Tailwind CSS · Three.js · React Three Fiber · Drei · @react-three/postprocessing · GSAP ScrollTrigger · Express (server).

## Where things live

- `src/content/company.ts` — **owner configuration**: contact details and the claim-verification flags (see below).
- `src/content/site.ts` — all page copy (from the Lucid Health company profile, design guide and planning document).
- `src/content/specialties.ts` — specialties; setting `supported: true` adds one to the site and creates `/specialties/<slug>`.
- `src/content/contact-services.json` — the form's service options (shared with the server's validation).
- `src/sections/` — the page sections. `src/pages/` — home, specialty pages, privacy, 404.
- `src/three/` — the 3D world: `layout.ts` (where each world sits and how the camera frames it), `CameraRig.tsx`, `Atmosphere.tsx` (sky, dust, light beams), `materials/` (shaders), `worlds/` (one file per world).
- `src/components/ScrollDirector.tsx` — maps native scroll to the camera's world coordinate (scrolling is never hijacked).
- `server/index.mjs` — production server + `POST /api/contact` + `GET /api/health`.

## Content integrity: the verification flags

Every item marked † ("confirm before printing") in the source documents is **switched off** in `src/content/company.ts` and is not shown anywhere until Lucid Health confirms it:

free audit / "no cost, no obligation", charge entry, claim scrubbing, underpayment analysis, dedicated team, works in your software, written quote, room to grow, the five-step MVA / workers' comp workflow, onboarding plan and timeline, pricing models (each one), software experience, supported states, and each data-protection practice (BAA before PHI, role-based access, encrypted connections, secure remote access, team NDAs).

Flip a flag to `true` only when it's genuinely true (security wording also needs legal/compliance review). Never add "HIPAA certified" — there is no such official certification. Additional specialties from the planning document stay hidden until confirmed.

## Before launch

- Fill in `company` in `src/content/company.ts`: email, phone, website, address, contact person, response time. Every source document had placeholders here, so nothing is shown until real details are added.
- Set the Railway variables for email notifications (below) and test a submission end to end.
- Review every verification flag with the owner.
- Have legal review `src/pages/PrivacyPage.tsx`.
- Point the custom domain at Railway and set `SITE_URL` / `CANONICAL_HOST`.

## Contact form

`POST /api/contact` validates the request (same rules as the browser), rejects bots with a honeypot and a per-IP rate limit, then:

1. writes the submission to the server log (visible in Railway),
2. appends it to `$DATA_DIR/submissions.jsonl` (Railway volume mounted at `/data`),
3. emails it to `NOTIFY_TO` once Resend or SMTP is configured. The email is sent in the background, so visitors never wait on the mail server.

The visitor only sees "Request received" when the server accepted the request; network or server errors are shown as errors. `GET /api/health` reports whether email and storage are active.

Railway variables:

- `DATA_DIR=/data`
- `NOTIFY_TO` — the inbox that receives enquiries
- `SMTP_HOST`, `SMTP_PORT` (465), `SMTP_USER`, `MAIL_FROM` (optional)
- `SMTP_PASS` — set by the owner in the Railway dashboard (never commit it)
- `RESEND_API_KEY` — optional; sends through Resend's HTTPS API instead of SMTP. Use it on Railway's Free/Trial/Hobby plans, where outbound SMTP is blocked (SMTP works on Pro).
- `SITE_URL` (e.g. `https://lucidhealth.com`) and `CANONICAL_HOST` (e.g. `lucidhealth.com`) once the domain is live

## Performance, accessibility and fallbacks

- First paint is plain HTML + CSS; three.js loads afterwards in its own chunk (not preloaded).
- Quality tiers (particle counts, post-processing, pixel ratio) adapt to the device and drop automatically if the frame rate falls. Force one with `?quality=low|medium|high`.
- Worlds far from the camera are not rendered; GPU resources are disposed on unmount.
- `prefers-reduced-motion`: the scene renders still frames only when the page changes, and text animations are off.
- No WebGL (or `?no3d`), or a lost GPU context: a static gradient backdrop; all content still works.
- Labels pinned to 3D objects duplicate content available in the page (tabs, lists), so they're hidden from screen readers; the tabs and menu are keyboard-operable.

## Analytics

`src/lib/analytics.ts` sends events (`cta_click`, `nav_click`, `stage_view`, `service_view`, `form_submit`, `form_error`) to Google Tag Manager's `dataLayer`, Plausible, or `window.lucidTrack` if any is present. No tracker is bundled and no form values are ever sent.

## Motion film (30 seconds)

`film/` is a standalone three.js piece that explains what Lucid Health does in six chapters
(access, coding, claims, payments, AR & denials, reporting) and ends on the audit call to action.
It is deterministic: `window.renderFrame(t)` draws the exact frame for time `t`, so it can be
rendered to video frame by frame. All copy comes from verified content in `src/content/site.ts`.

```bash
npx vite --config vite.film.config.ts          # preview it playing at http://localhost:5173
npx vite build --config vite.film.config.ts    # build it to .film-dist
node scripts/render-film.mjs                   # render → public/media/*.mp4, *.webm, poster
node scripts/render-film.mjs --stills 3,9,27   # review stills only
```

The render needs Playwright with Chromium and ffmpeg (libx264, libvpx-vp9). The home page plays
the film muted and inline while it is on screen (`src/sections/Film.tsx`), waits for a click
when the visitor prefers reduced motion, and lists the film's text below it.

## Photography

`public/img/*.webp` are the four photos from the Lucid Health company profile, listed with alt
text in `src/content/photos.ts`. `scripts/clean-photos.py` blanks the computer screens (they
showed patient-record-like data) and removes a third-party practice logo and a staff name badge;
`scripts/prepare-photos.mjs` exports the 900 px and 1600 px WebP files. To add photography
(chiropractic, pain management and clinic interiors would help most), add licensed images the
same way and reference them from `photos.ts`.
