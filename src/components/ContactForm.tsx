import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import servicesList from '../content/contact-services.json'
import { supportedSpecialties } from '../content/specialties'
import { company, cta, trust } from '../content/site'
import { track } from '../lib/analytics'

type Errors = Partial<Record<'name' | 'email' | 'phone' | 'services' | 'message' | 'consent', string>>
type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent'; id: string } | { kind: 'error'; message: string }

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)

export function validate(d: { name: string; email: string; phone: string; services: string[]; message: string; consent: boolean }): Errors {
  const e: Errors = {}
  if (d.name.trim().length < 2) e.name = 'Enter your name.'
  if (!emailOk(d.email.trim())) e.email = 'Enter an email address like name@practice.com.'
  if (d.phone && !/^[+()\d\s.-]{6,}$/.test(d.phone)) e.phone = 'Enter a phone number using digits, spaces or +.'
  if (!d.services.length) e.services = 'Choose at least one area you’re interested in.'
  if (d.message.trim().length < 10) e.message = 'Tell us a little more: at least 10 characters.'
  if (!d.consent) e.consent = 'Please agree to the privacy notice so we can reply.'
  return e
}

export function ContactForm() {
  const [services, setServices] = useState<string[]>([servicesList[0].value])
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  const toggle = (v: string) => setServices((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]))

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const data = {
      name: String(f.get('name') || ''),
      email: String(f.get('email') || ''),
      phone: String(f.get('phone') || ''),
      company: String(f.get('company') || ''),
      specialty: String(f.get('specialty') || ''),
      state: String(f.get('state') || ''),
      services,
      message: String(f.get('message') || ''),
      consent: f.get('consent') === 'on',
      website: String(f.get('website') || ''),
      page: location.pathname,
    }
    const errs = validate(data)
    setErrors(errs)
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0]
      document.getElementById(`f-${first}`)?.focus()
      return
    }
    setStatus({ kind: 'sending' })
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      const body = await res.json().catch(() => ({}))
      if (res.ok && body.ok) {
        setStatus({ kind: 'sent', id: body.id })
        track('form_submit', { form: 'audit_request', services: services.length })
        return
      }
      if (res.status === 422 && body.errors) { setErrors(body.errors); setStatus({ kind: 'idle' }); return }
      setStatus({ kind: 'error', message: body.error || 'Something went wrong sending your request.' })
    } catch {
      setStatus({ kind: 'error', message: 'We couldn’t reach our server. Check your connection and try again.' })
    }
    track('form_error', { form: 'audit_request' })
  }

  if (status.kind === 'sent') {
    return (
      <div className="glass-panel p-8" role="status" aria-live="polite">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal/20" style={{ animation: 'pulse-dot 2s infinite' }}>
          <svg width="22" height="22" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7.5 5.5 11 12 3.5" stroke="#3FD6CF" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <h3 className="mt-5 font-display text-2xl font-semibold text-white">Request received.</h3>
        <p className="mt-2 text-mist/75">Thank you. Our team will review your request and reply to the email address you provided{company.responseTime ? ` ${company.responseTime}` : ''}.</p>
        <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-mist/50">Reference · {status.id.slice(0, 8)}</p>
      </div>
    )
  }

  const err = (k: keyof Errors) => errors[k] && <p id={`e-${k}`} className="mt-1.5 text-sm text-coral">{errors[k]}</p>
  const aria = (k: keyof Errors) => ({ 'aria-invalid': errors[k] ? true : undefined, 'aria-describedby': errors[k] ? `e-${k}` : undefined })

  return (
    <form onSubmit={submit} noValidate className="glass-panel p-6 sm:p-8" aria-labelledby="form-title">
      <h3 id="form-title" className="font-display text-xl font-semibold text-white">{cta.primary}</h3>
      <p className="mt-1 text-sm text-mist/65">Fields marked * are required.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="f-name" className="label">Your name *</label>
          <input id="f-name" name="name" autoComplete="name" className="field" {...aria('name')} />
          {err('name')}
        </div>
        <div>
          <label htmlFor="f-company" className="label">Practice / organization</label>
          <input id="f-company" name="company" autoComplete="organization" className="field" />
        </div>
        <div>
          <label htmlFor="f-email" className="label">Work email *</label>
          <input id="f-email" name="email" type="email" autoComplete="email" inputMode="email" className="field" {...aria('email')} />
          {err('email')}
        </div>
        <div>
          <label htmlFor="f-phone" className="label">Phone</label>
          <input id="f-phone" name="phone" type="tel" autoComplete="tel" className="field" {...aria('phone')} />
          {err('phone')}
        </div>
        <div>
          <label htmlFor="f-specialty" className="label">Specialty</label>
          <select id="f-specialty" name="specialty" className="field appearance-none" defaultValue="">
            <option value="" className="bg-deep">Select…</option>
            {supportedSpecialties.map((s) => <option key={s.slug} className="bg-deep">{s.name}</option>)}
            <option className="bg-deep">Multi-specialty</option>
            <option className="bg-deep">Other</option>
          </select>
        </div>
        <div>
          <label htmlFor="f-state" className="label">State</label>
          <input id="f-state" name="state" autoComplete="address-level1" className="field" />
        </div>
      </div>

      <fieldset className="mt-6" aria-describedby={errors.services ? 'e-services' : undefined}>
        <legend className="label">I’m interested in *</legend>
        <div className="flex flex-wrap gap-2" id="f-services" tabIndex={-1}>
          {servicesList.map((s) => {
            const on = services.includes(s.value)
            return (
              <label key={s.value} className={`flex min-h-[40px] cursor-pointer items-center rounded-full px-3.5 text-[13px] transition has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-teal-light ${on ? 'bg-teal/20 text-white' : 'text-mist/70 hover:text-white'}`} style={{ boxShadow: on ? 'inset 0 0 0 1px rgba(63,214,207,.8)' : 'inset 0 0 0 1px rgba(238,244,248,.14)' }}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(s.value)} />
                {s.value}
              </label>
            )
          })}
        </div>
        {err('services')}
      </fieldset>

      <div className="mt-6">
        <label htmlFor="f-message" className="label">How does your billing run today? *</label>
        <textarea id="f-message" name="message" rows={4} className="field resize-y" {...aria('message')} placeholder="Practice size, current billing setup, what’s getting stuck…" />
        <p className="mt-1.5 text-xs text-coral/90">{trust.formNote}</p>
        {err('message')}
      </div>

      {/* honeypot: hidden from people, tempting to bots */}
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <div className="mt-5">
        <label className="flex items-start gap-3 text-sm text-mist/75">
          <input id="f-consent" name="consent" type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-teal" {...aria('consent')} />
          <span>I agree that Lucid Health may use these details to respond to my request, as described in the <Link to="/privacy" className="text-teal-light underline underline-offset-4">privacy notice</Link>.</span>
        </label>
        {err('consent')}
      </div>

      {status.kind === 'error' && (
        <div role="alert" className="mt-5 rounded-xl bg-coral/10 p-4 text-sm text-coral" style={{ boxShadow: 'inset 0 0 0 1px rgba(242,106,75,.4)' }}>
          {status.message}
          {company.email && <> You can also email <a className="underline" href={`mailto:${company.email}`}>{company.email}</a>.</>}
        </div>
      )}

      <button type="submit" disabled={status.kind === 'sending'} className="btn-primary mt-6 w-full disabled:cursor-wait disabled:opacity-70 sm:w-auto">
        {status.kind === 'sending' ? 'Sending…' : 'Send request'}
      </button>
    </form>
  )
}
