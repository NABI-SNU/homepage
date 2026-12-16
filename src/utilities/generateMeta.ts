import type { Metadata } from 'next'

import type { Config, Media } from '../payload-types'

import { mergeOpenGraph } from './mergeOpenGraph'
import { getServerSideURL } from './getURL'
import { SITE } from './siteConfig'

const getImageURL = (image?: Media | Config['db']['defaultIDType'] | null) => {
  const serverUrl = getServerSideURL()

  let url = serverUrl + SITE.ogImagePath

  if (image && typeof image === 'object' && 'url' in image) {
    const ogUrl = image.sizes?.og?.url || image.url

    if (ogUrl) url = /^https?:\/\//i.test(ogUrl) ? ogUrl : serverUrl + ogUrl
  }

  return url
}

type MetaDoc = {
  description?: string | null
  meta?: {
    description?: string | null
    image?: Media | Config['db']['defaultIDType'] | null
    title?: string | null
  } | null
  slug?: string | string[] | null
  title?: string | null
}

const getPathFromDoc = (doc?: MetaDoc | null): string | undefined => {
  const slug = doc?.slug

  if (Array.isArray(slug)) {
    const segments = slug.map((segment) => segment.trim()).filter(Boolean)
    return segments.length > 0 ? `/${segments.join('/')}` : undefined
  }

  if (typeof slug === 'string' && slug.trim()) {
    return `/${slug.trim()}`
  }

  return undefined
}

/** Search results show roughly the first 60 characters of a title. */
const MAX_TITLE_LENGTH = 60

const normalizeTitle = (value?: string | null) => {
  const trimmed = value?.replace(/\s+/g, ' ').trim()
  if (!trimmed) return `${SITE.name} | ${SITE.tagline}`
  if (trimmed.toLowerCase().includes(SITE.name.toLowerCase())) return trimmed
  const suffixed = `${trimmed} | ${SITE.name}`
  // A long title would push the site name past the cut anyway, along with its own last words;
  // the site name already shows next to the result, so drop it rather than the content.
  return suffixed.length > MAX_TITLE_LENGTH ? trimmed : suffixed
}

/** Search-result snippets are cut at roughly 160 characters; keep the cut on a word boundary. */
const clampDescription = (value?: string | null): string | undefined => {
  const text = value?.replace(/\s+/g, ' ').trim()
  if (!text) return undefined
  if (text.length <= 160) return text
  const cut = text.slice(0, 157)
  return `${cut.slice(0, cut.lastIndexOf(' ') > 100 ? cut.lastIndexOf(' ') : 157)}…`
}

export const generateMeta = async (args: {
  /** Use the title verbatim instead of appending " | NABI Labs" (the home page). */
  absoluteTitle?: boolean
  canonical?: string
  description?: string | null
  doc?: MetaDoc | null
  path?: string
  robots?: Metadata['robots']
  title?: string | null
  /** Open Graph type: `article` for posts, news, notes and wiki pages. */
  type?: 'article' | 'profile' | 'website'
}): Promise<Metadata> => {
  const { absoluteTitle, canonical, description, doc, path, robots, title, type } = args

  const resolvedPath = (canonical || path || getPathFromDoc(doc))?.trim()
  const resolvedDescription =
    clampDescription(description || doc?.meta?.description || doc?.description) || SITE.description
  const rawTitle = title || doc?.meta?.title || doc?.title
  const resolvedTitle = absoluteTitle && rawTitle ? rawTitle.trim() : normalizeTitle(rawTitle)
  const ogImage = getImageURL(doc?.meta?.image)

  return {
    alternates: resolvedPath
      ? {
          canonical: resolvedPath,
        }
      : undefined,
    description: resolvedDescription,
    openGraph: mergeOpenGraph({
      description: resolvedDescription,
      images: ogImage
        ? [
            {
              url: ogImage,
            },
          ]
        : undefined,
      title: resolvedTitle,
      type: type || 'website',
      url: resolvedPath || '/',
    }),
    robots,
    // Already suffixed with the site name: bypass the layout's "%s | NABI Labs" template.
    title: { absolute: resolvedTitle },
    twitter: {
      card: 'summary_large_image',
      description: resolvedDescription,
      images: ogImage ? [ogImage] : undefined,
      title: resolvedTitle,
    },
  }
}
