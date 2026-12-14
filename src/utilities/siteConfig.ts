/**
 * Site identity used for titles, descriptions, Open Graph, sitemaps and structured data.
 * Change the group's name or tagline here, not in individual pages.
 */
export const SITE = {
  /** Brand appended to page titles: "Posts | NABI Labs". */
  name: 'NABI Labs',
  shortName: 'NABI',
  fullName: 'Natural and Artificial Brain Intelligence',
  tagline: 'Computational Neuroscience & NeuroAI Study Group at SNU',
  description:
    'NABI (Natural and Artificial Brain Intelligence) is a computational neuroscience and NeuroAI study group at Seoul National University College of Medicine: paper discussions, research notebooks, seminars and a symposium.',
  /** Production origin, used when no deployment URL is configured. */
  productionURL: 'https://nabilab.org',
  locale: 'en_US',
  /** Default social preview image, relative to the site origin. */
  ogImagePath: '/preview.webp',
  logoPath: '/apple-touch-icon.png',
  institution: {
    name: 'Seoul National University College of Medicine',
    url: 'https://medicine.snu.ac.kr',
  },
  address: {
    addressCountry: 'KR',
    addressLocality: 'Seoul',
  },
  /** Profiles that represent the group elsewhere (schema.org `sameAs`). */
  sameAs: ['https://github.com/nabi-snu'],
  topics: [
    'Computational neuroscience',
    'NeuroAI',
    'Artificial intelligence',
    'Neuroscience',
    'Machine learning',
  ],
} as const

/**
 * Absolute origin for canonical URLs, sitemaps and structured data. Unlike `getServerSideURL`
 * this never falls back to localhost in production and always carries a scheme
 * (`VERCEL_PROJECT_PRODUCTION_URL` is a bare host name).
 */
export const getSiteURL = (): string => {
  const configured =
    process.env.NEXT_PUBLIC_SERVER_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '')

  const origin =
    configured ||
    (process.env.NODE_ENV === 'production' ? SITE.productionURL : 'http://localhost:3000')

  return origin.replace(/\/+$/, '')
}

/** Absolute URL for a site path; paths are trimmed and each segment percent-encoded once. */
export const absoluteURL = (path = '/'): string => {
  if (/^https?:\/\//i.test(path)) return path

  const encodedPath = path
    .trim()
    .split('/')
    .map((segment) => {
      const trimmed = segment.trim()
      try {
        return encodeURIComponent(decodeURIComponent(trimmed))
      } catch {
        return encodeURIComponent(trimmed)
      }
    })
    .join('/')

  return `${getSiteURL()}${encodedPath.startsWith('/') ? '' : '/'}${encodedPath}`
}
