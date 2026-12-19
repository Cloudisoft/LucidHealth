import seo from '../content/seo.json'

type Meta = { title: string; description: string }
const routes = seo.routes as Record<string, Meta & { og: string }>

/** Page titles and descriptions by section id; shared with the server, which writes them into the HTML. */
export const META: Record<string, Meta> = Object.fromEntries(
  Object.entries(routes).map(([path, m]) => [path === '/' ? 'home' : path.slice(1), { title: m.title, description: m.description }]),
)

/** OG image for a path, falling back to the home image. */
export const ogImage = (path: string) => `/og/${routes[path]?.og ?? 'home'}.jpg`
