import type { Metadata } from 'next'

/**
 * Pages with almost no content of their own dilute how search engines judge the whole site
 * (Search Console reports them as "Crawled – currently not indexed"). They stay reachable and
 * linked, but are left out of the sitemap and marked `noindex, follow` until they fill up.
 */
export const MIN_POSTS_FOR_INDEXED_LISTING = 2

export const THIN_PAGE_ROBOTS: Metadata['robots'] = { follow: true, index: false }

/** A topic or category page that lists a single post duplicates that post. */
export const isThinListing = (postCount: number): boolean =>
  postCount < MIN_POSTS_FOR_INDEXED_LISTING

/** A member page with no bio and no posts is a name and a few tags. */
export const isThinProfile = ({
  bio,
  postCount,
}: {
  bio?: string | null
  postCount: number
}): boolean => !bio?.trim() && postCount === 0
