/**
 * ============================================================================
 *  OWNER CONFIGURATION — Lucid Health
 * ============================================================================
 *  Source of truth: Lucid Health Company Profile v1, the Promotional PDF
 *  Content & Design Guide, and "USA Medical Billing – Lucid Health" planning doc.
 *
 *  Contact details below were PLACEHOLDERS in every source document
 *  ([phone number], [Email], [Full address], [www.yourwebsite.com]).
 *  They are left null on purpose. Anything null is simply not rendered.
 *  Fill them in with real, tested details — never invented ones.
 * ============================================================================
 */

export interface ContactPerson {
  name: string
  title: string
  initials: string
}

export interface CompanyInfo {
  name: string
  tagline: string | null
  email: string | null
  phone: string | null
  website: string | null
  address: string | null
  contactPerson: ContactPerson | null
  /** e.g. "within one business day" — only if Lucid Health commits to it */
  responseTime: string | null
  /** Parent company. Lucid Health is a LucidAccuracy business on its own domain. */
  parent: { name: string; url: string; description: string; markets: string[] }
  /** Offices as published on the parent company's website */
  offices: { region: string; lines: string[] }[]
}

export const company: CompanyInfo = {
  name: 'Lucid Health',
  tagline: null,
  // Contact details as published on lucidaccuracy.com (contact page, privacy policy and footer)
  email: 'info@lucidaccuracy.com',
  phone: '+1 307-999-9564',
  website: null,
  address: null,
  contactPerson: null,
  // lucidaccuracy.com contact page: "Someone from our team will contact you within 24–48 hours."
  responseTime: 'within 24–48 hours',
  parent: {
    name: 'LucidAccuracy',
    url: 'https://lucidaccuracy.com',
    description: 'a global workforce, technology and AI solutions company',
    markets: ['United States', 'Canada', 'United Kingdom', 'Europe', 'India', 'Australia'],
  },
  offices: [
    { region: 'California', lines: ['1401 21st St, Ste R', 'Sacramento, CA 95811'] },
    { region: 'Connecticut', lines: ['2389 Main St, Ste 100', 'Glastonbury, CT 06033'] },
    { region: 'Ohio', lines: ['6545 Market Ave North, Ste 100', 'Canton, OH 44721'] },
  ],
}

/**
 * ============================================================================
 *  CLAIM VERIFICATION FLAGS
 * ============================================================================
 *  Every item marked "†" ("confirm before printing") in the source documents
 *  is listed here and defaults to `false`. While false, the website does NOT
 *  show that claim anywhere. Flip a flag to `true` only after Lucid Health has
 *  confirmed it is genuinely true (and, for security/compliance wording, after
 *  legal/compliance review). Never add "HIPAA certified" — no such official
 *  certification exists.
 * ============================================================================
 */
export const verified = {
  /** "Free billing audit" / "No cost and no obligation." */
  freeAudit: false,
  /** Service line: Charge entry — timely charges with documentation checks */
  chargeEntry: false,
  /** Service line: Claim scrubbing — edits applied before claims go out */
  claimScrubbing: false,
  /** Service line: Underpayment & contract analysis */
  underpaymentAnalysis: false,
  /** Proof point: dedicated team assigned to your practice */
  dedicatedTeam: false,
  /** Proof point: works inside your existing EHR / PM system, no migration */
  worksInYourSoftware: false,
  /** Proof point: written custom quote before any work begins */
  writtenQuote: false,
  /** Proof point: room to grow, solo provider to multi-provider group */
  roomToGrow: false,
  /** MVA / workers' comp five-step workflow (case setup → case-level reporting) */
  injuryWorkflowSteps: false,
  /** Three-phase onboarding plan */
  onboardingPlan: false,
  /** Pricing models section (each model also needs to be confirmed below) */
  pricingModels: false,
  /** Data-protection practices — each one individually */
  security: {
    baaBeforePhi: false,
    roleBasedAccess: false,
    encryptedConnections: false,
    secureRemoteAccess: false,
    teamNdas: false,
  },
} as const

/** Pricing models from the profile — all "†". Set `offered: true` per model once confirmed. */
export const pricingModels = [
  { id: 'percentage', title: 'Percentage of collections', body: 'Our fee is tied to what we collect for you.', offered: false },
  { id: 'fte', title: 'Dedicated FTE', body: 'A full-time specialist or team working only on your practice.', offered: false },
  { id: 'per-claim', title: 'Per claim or transaction', body: 'Pay for each claim or completed task.', offered: false },
  { id: 'hourly', title: 'Hourly or task-based', body: 'Flexible support for specific tasks or projects.', offered: false },
  { id: 'hybrid', title: 'Hybrid', body: 'A mix of models built around how you run.', offered: false },
]

/** Software the team has hands-on experience with — "†". Add only what is truly used. */
export const softwareExperience: string[] = []

/** US states supported for MVA / workers' comp billing — "†" placeholder in source. */
export const supportedInjuryStates: string[] = []

/** Onboarding timeline label, e.g. "4 to 6 weeks" — placeholder in source. */
export const onboardingTimeline: string | null = null
