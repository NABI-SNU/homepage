import type { Media, User } from '@/payload-types'

import { absoluteURL, getSiteURL, SITE } from './siteConfig'
import { getLatestPersonRoleAssignment, formatPersonRoleLabel } from './personRoles'
import { parseResearchTags } from './researchTags'

/**
 * schema.org builders for the JSON-LD emitted on public pages. Every builder returns plain data;
 * render it with `<JsonLd data={...} />`. Nodes reference the organization by `@id` so search
 * engines join them into one graph for the site.
 */

type Node = Record<string, unknown>

export const organizationID = () => `${getSiteURL()}/#organization`
export const websiteID = () => `${getSiteURL()}/#website`

const compact = <T extends Node>(node: T): T =>
  Object.fromEntries(
    Object.entries(node).filter(
      ([, value]) =>
        value !== undefined &&
        value !== null &&
        value !== '' &&
        !(Array.isArray(value) && value.length === 0),
    ),
  ) as T

export const mediaURL = (media: unknown): string | undefined => {
  if (!media || typeof media !== 'object') return undefined
  const { url, sizes } = media as Media
  const preferred = sizes?.og?.url || url
  if (!preferred) return undefined
  return absoluteURL(preferred)
}

const isoDate = (value?: string | null): string | undefined => {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

const plainText = (value?: string | null, max = 300): string | undefined => {
  const text = value?.replace(/\s+/g, ' ').trim()
  if (!text) return undefined
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

/** The group itself; emitted on the home and about pages. */
export const organizationNode = (): Node =>
  compact({
    '@type': 'ResearchOrganization',
    '@id': organizationID(),
    name: SITE.name,
    alternateName: [SITE.shortName, SITE.fullName],
    url: `${getSiteURL()}/`,
    logo: absoluteURL(SITE.logoPath),
    image: absoluteURL(SITE.ogImagePath),
    description: SITE.description,
    knowsAbout: [...SITE.topics],
    address: { '@type': 'PostalAddress', ...SITE.address },
    location: {
      '@type': 'Place',
      name: SITE.institution.name,
      address: { '@type': 'PostalAddress', ...SITE.address },
    },
    sameAs: [...SITE.sameAs],
  })

/** The website, with the sitelinks search box pointing at /search. */
export const websiteNode = (): Node => ({
  '@type': 'WebSite',
  '@id': websiteID(),
  name: SITE.name,
  alternateName: SITE.shortName,
  url: `${getSiteURL()}/`,
  inLanguage: 'en',
  publisher: { '@id': organizationID() },
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${getSiteURL()}/search?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
})

export const graph = (...nodes: Array<Node | null | undefined>): Node => ({
  '@context': 'https://schema.org',
  '@graph': nodes.filter(Boolean),
})

export type Crumb = { name: string; path: string }

export const breadcrumbNode = (crumbs: Crumb[]): Node => ({
  '@type': 'BreadcrumbList',
  itemListElement: [{ name: 'Home', path: '/' }, ...crumbs].map((crumb, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: crumb.name,
    item: absoluteURL(crumb.path),
  })),
})

type PersonLike = Pick<
  User,
  'avatar' | 'bio' | 'name' | 'research' | 'roleAssignments' | 'slug' | 'socials'
>

/** A member, linked to the group; used on profile pages and as article authors. */
export const personNode = (person: Partial<PersonLike>, options: { full?: boolean } = {}): Node => {
  const url = person.slug ? absoluteURL(`/people/${person.slug}`) : undefined
  const base = compact({
    '@type': 'Person',
    '@id': url ? `${url}#person` : undefined,
    name: person.name || undefined,
    url,
  })
  if (!options.full) return base

  const latestRole = getLatestPersonRoleAssignment(person.roleAssignments)

  return compact({
    ...base,
    image: mediaURL(person.avatar),
    description: plainText(person.bio),
    jobTitle: latestRole
      ? `${formatPersonRoleLabel(latestRole.role)}, ${SITE.shortName}`
      : undefined,
    memberOf: { '@id': organizationID() },
    knowsAbout: parseResearchTags(person.research),
    sameAs: (person.socials || [])
      .map((social) => social?.url?.trim())
      .filter((value): value is string => Boolean(value && /^https?:\/\//i.test(value))),
  })
}

type ArticleArgs = {
  authors?: Array<Partial<PersonLike> | number | null | undefined> | null
  dateModified?: string | null
  datePublished?: string | null
  description?: string | null
  image?: unknown
  keywords?: string[]
  path: string
  title: string
  type?: 'Article' | 'BlogPosting' | 'NewsArticle' | 'ScholarlyArticle'
}

/** Posts, news, research notes and wiki pages. */
export const articleNode = ({
  authors,
  dateModified,
  datePublished,
  description,
  image,
  keywords,
  path,
  title,
  type = 'Article',
}: ArticleArgs): Node => {
  const url = absoluteURL(path)
  const authorNodes = (authors || [])
    .filter((author): author is Partial<PersonLike> =>
      Boolean(author && typeof author === 'object'),
    )
    .map((author) => personNode(author))
    .filter((node) => Boolean(node.name))

  return compact({
    '@type': type,
    '@id': `${url}#article`,
    headline: plainText(title, 110),
    description: plainText(description),
    url,
    mainEntityOfPage: url,
    image: mediaURL(image) || absoluteURL(SITE.ogImagePath),
    datePublished: isoDate(datePublished),
    dateModified: isoDate(dateModified) || isoDate(datePublished),
    author: authorNodes.length > 0 ? authorNodes : { '@id': organizationID() },
    publisher: { '@id': organizationID() },
    isPartOf: { '@id': websiteID() },
    inLanguage: 'en',
    keywords: keywords && keywords.length > 0 ? keywords.join(', ') : undefined,
  })
}

type EventArgs = {
  date?: string | null
  description?: string | null
  image?: unknown
  location?: string | null
  path: string
  recordingUrl?: string | null
  title: string
}

/** Symposium sessions and seminars organized by the group. */
export const eventNode = ({
  date,
  description,
  image,
  location,
  path,
  recordingUrl,
  title,
}: EventArgs): Node => {
  const startDate = isoDate(date)
  const place = location?.trim()

  return compact({
    '@type': 'Event',
    name: title,
    description: plainText(description),
    url: absoluteURL(path),
    image: mediaURL(image) || absoluteURL(SITE.ogImagePath),
    startDate,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: place
      ? {
          '@type': 'Place',
          name: place,
          address: { '@type': 'PostalAddress', ...SITE.address },
        }
      : undefined,
    organizer: { '@id': organizationID() },
    recordedIn: recordingUrl
      ? { '@type': 'CreativeWork', url: recordingUrl, name: `${title} (recording)` }
      : undefined,
  })
}

export const faqNode = (
  items: Array<{ answer?: string | null; question?: string | null }>,
): Node | null => {
  const entries = items.filter((item) => item.question?.trim() && item.answer?.trim())
  if (entries.length === 0) return null

  return {
    '@type': 'FAQPage',
    mainEntity: entries.map((item) => ({
      '@type': 'Question',
      name: item.question!.trim(),
      acceptedAnswer: { '@type': 'Answer', text: item.answer!.trim() },
    })),
  }
}

/** A list page (people directory, posts, notes): helps engines see the page's items. */
export const collectionPageNode = ({
  description,
  items,
  name,
  path,
}: {
  description?: string
  items?: Array<{ name?: string | null; path: string }>
  name: string
  path: string
}): Node =>
  compact({
    '@type': 'CollectionPage',
    name,
    description,
    url: absoluteURL(path),
    isPartOf: { '@id': websiteID() },
    about: { '@id': organizationID() },
    mainEntity:
      items && items.length > 0
        ? {
            '@type': 'ItemList',
            itemListElement: items.slice(0, 100).map((item, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              url: absoluteURL(item.path),
              name: item.name || undefined,
            })),
          }
        : undefined,
  })
