/**
 * Analytics hook. No tracker is bundled. If the owner adds one (Google Tag
 * Manager's dataLayer, Plausible, or a custom `window.lucidTrack`), events
 * flow to it automatically. Nothing personal is ever sent: no form values.
 */
type Props = Record<string, string | number | boolean | undefined>

declare global {
  interface Window {
    dataLayer?: unknown[]
    plausible?: (event: string, opts?: { props?: Props }) => void
    lucidTrack?: (event: string, props?: Props) => void
  }
}

export function track(event: string, props: Props = {}) {
  try {
    window.dataLayer?.push({ event, ...props })
    window.plausible?.(event, { props })
    window.lucidTrack?.(event, props)
    if (import.meta.env.DEV) console.debug('[track]', event, props)
  } catch {
    /* analytics must never break the page */
  }
}
