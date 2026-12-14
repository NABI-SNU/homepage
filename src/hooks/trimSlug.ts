import type { CollectionBeforeValidateHook } from 'payload'

/**
 * Slugs become URL path segments. A slug typed with surrounding whitespace ("alignet ") saves
 * fine but its clean URL 404s while the sitemap advertises the broken one, so normalise it on
 * every save: trim, and collapse inner whitespace to hyphens.
 */
export const trimSlug: CollectionBeforeValidateHook = ({ data }) => {
  if (!data || typeof data !== 'object') return data

  const slug = (data as { slug?: unknown }).slug
  if (typeof slug !== 'string') return data

  const normalized = slug.trim().replace(/\s+/g, '-')
  if (normalized === slug) return data

  return { ...data, slug: normalized }
}
