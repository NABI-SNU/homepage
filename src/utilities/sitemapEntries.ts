import config from '@payload-config'
import { getPayload } from 'payload'

import { getActivityPath } from '@/utilities/activityURL'
import { POSTS_PER_PAGE } from '@/utilities/getPosts'
import { isThinListing, isThinProfile } from './thinPages'
import { absoluteURL } from '@/utilities/siteConfig'

export type SitemapEntry = {
  lastmod?: string
  loc: string
}

type Dated = { updatedAt?: string | null }

/** Latest `updatedAt` across documents; undefined when there is nothing to date the page by. */
const latest = (...groups: Array<Array<Dated | null | undefined>>): string | undefined => {
  const dates = groups
    .flat()
    .map((doc) => doc?.updatedAt)
    .filter((value): value is string => Boolean(value))
    .sort()
  return dates.at(-1)
}

const relationIDs = (value: unknown): number[] =>
  Array.isArray(value)
    ? value
        .map((item) =>
          typeof item === 'number'
            ? item
            : item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'number'
              ? (item as { id: number }).id
              : null,
        )
        .filter((id): id is number => id !== null)
    : []

const entry = (path: string, lastmod?: string | null): SitemapEntry => ({
  loc: absoluteURL(path),
  ...(lastmod ? { lastmod: new Date(lastmod).toISOString() } : {}),
})

const published = { _status: { equals: 'published' } } as const

type PublishedDoc = Dated & {
  activityType?: string | null
  authors?: unknown
  categories?: unknown
  slug?: string | null
  tags?: unknown
}

type FindPublished = (args: Record<string, unknown>) => Promise<{ docs: PublishedDoc[] }>

const findPublished = async (
  collection: 'activities' | 'announcements' | 'news' | 'posts' | 'research' | 'wiki',
  extraSelect: Record<string, true> = {},
): Promise<PublishedDoc[]> => {
  const payload = await getPayload({ config })
  // One loosely typed call site: the union of six collections' select types is too wide for tsc.
  const find = payload.find.bind(payload) as unknown as FindPublished
  const result = await find({
    collection,
    depth: 0,
    draft: false,
    limit: 2000,
    overrideAccess: false,
    pagination: false,
    select: { slug: true, updatedAt: true, ...extraSelect },
    where: published,
  })
  return result.docs
}

/** Published posts, dated by their own last edit. */
export const getPostsSitemapEntries = async (): Promise<SitemapEntry[]> => {
  const posts = await findPublished('posts')

  return posts
    .filter((post) => post.slug?.trim())
    .map((post) => entry(`/posts/${post.slug!.trim()}`, post.updatedAt))
}

/**
 * Every indexable page except individual posts. Listing pages are dated by the newest item they
 * show; pages with no content-derived date carry no `lastmod` rather than "now", which search
 * engines learn to ignore. `/search` is deliberately absent (it is `noindex`).
 */
export const getSiteSitemapEntries = async (): Promise<SitemapEntry[]> => {
  const payload = await getPayload({ config })

  const [posts, news, research, wiki, activities, announcements, people, tags, categories] =
    await Promise.all([
      findPublished('posts', { authors: true, categories: true, tags: true }),
      findPublished('news'),
      findPublished('research'),
      findPublished('wiki'),
      findPublished('activities', { activityType: true }),
      findPublished('announcements'),
      payload
        .find({
          collection: 'users',
          depth: 0,
          limit: 2000,
          overrideAccess: false,
          pagination: false,
          select: { bio: true, slug: true, updatedAt: true },
          where: { isVisible: { equals: true } },
        })
        .then((result) => result.docs),
      payload
        .find({
          collection: 'tags',
          depth: 0,
          limit: 2000,
          overrideAccess: false,
          pagination: false,
          select: { slug: true },
        })
        .then((result) => result.docs),
      payload
        .find({
          collection: 'categories',
          depth: 0,
          limit: 500,
          overrideAccess: false,
          pagination: false,
          select: { slug: true },
        })
        .then((result) => result.docs),
    ])

  const [aboutPage, contactPage, homePage] = await Promise.all(
    (['aboutPage', 'contactPage', 'homePage'] as const).map((slug) =>
      payload.findGlobal({ slug, depth: 0 }).catch(() => null),
    ),
  )

  const byType = (type: string) => activities.filter((item) => item.activityType === type)
  const symposia = byType('symposium')
  const conferences = byType('conference')
  const seminars = byType('seminar')

  // Topic and category pages exist for every tag/category, but only ones listing at least two
  // published posts are worth indexing (see thinPages.ts); each is dated by its newest post.
  // Member pages need a bio or a post for the same reason.
  const postsByTag = new Map<number, Dated[]>()
  const postsByCategory = new Map<number, Dated[]>()
  const postsByAuthor = new Map<number, number>()
  for (const post of posts) {
    for (const id of relationIDs(post.tags))
      postsByTag.set(id, [...(postsByTag.get(id) || []), post])
    for (const id of relationIDs(post.authors))
      postsByAuthor.set(id, (postsByAuthor.get(id) || 0) + 1)
    for (const id of relationIDs(post.categories))
      postsByCategory.set(id, [...(postsByCategory.get(id) || []), post])
  }

  const postPageCount = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE))
  const everything = [posts, news, research, wiki, activities, announcements]

  const listingPages: SitemapEntry[] = [
    entry('/', latest(...everything, [homePage as Dated])),
    entry('/about', latest([aboutPage as Dated], posts)),
    entry('/people', latest(people)),
    entry('/posts', latest(posts)),
    ...Array.from({ length: postPageCount - 1 }, (_, index) =>
      entry(`/posts/page/${index + 2}`, latest(posts)),
    ),
    entry('/news', latest(news)),
    entry('/labs', latest(research)),
    entry('/references', latest(posts, news, research, announcements)),
    entry('/wiki', latest(wiki)),
    entry('/wiki/graph', latest(wiki)),
    entry('/symposium', latest(symposia)),
    entry('/conferences', latest(conferences)),
    entry('/seminars', latest(seminars)),
    entry('/announcements', latest(announcements)),
    entry('/join', latest([homePage as Dated], announcements)),
    entry('/contact', latest([contactPage as Dated])),
    entry('/charter'),
  ]

  const withSlug = <T extends { slug?: string | null }>(docs: T[]) =>
    docs.filter((doc) => doc.slug?.trim())

  return [
    ...listingPages,
    ...withSlug(people)
      .filter(
        (person) =>
          !isThinProfile({ bio: person.bio, postCount: postsByAuthor.get(person.id) || 0 }),
      )
      .map((person) => entry(`/people/${person.slug!.trim()}`, person.updatedAt)),
    ...withSlug(news).map((item) => entry(`/news/${item.slug!.trim()}`, item.updatedAt)),
    ...withSlug(research).map((item) => entry(`/labs/${item.slug!.trim()}`, item.updatedAt)),
    ...withSlug(wiki).map((item) => entry(`/wiki/${item.slug!.trim()}`, item.updatedAt)),
    ...withSlug(symposia).map((item) => entry(`/symposium/${item.slug!.trim()}`, item.updatedAt)),
    ...withSlug(conferences).map((item) =>
      entry(`/conferences/${item.slug!.trim()}`, item.updatedAt),
    ),
    ...withSlug(seminars).flatMap((item) => {
      const path = getActivityPath({ ...item, slug: item.slug!.trim() } as never)
      return path ? [entry(path, item.updatedAt)] : []
    }),
    ...withSlug(announcements).map((item) =>
      entry(`/announcements/${item.slug!.trim()}`, item.updatedAt),
    ),
    ...withSlug(tags)
      .filter((tag) => !isThinListing(postsByTag.get(tag.id)?.length || 0))
      .map((tag) => entry(`/topics/${tag.slug!.trim()}`, latest(postsByTag.get(tag.id) || []))),
    ...withSlug(categories)
      .filter((category) => !isThinListing(postsByCategory.get(category.id)?.length || 0))
      .map((category) =>
        entry(`/category/${category.slug!.trim()}`, latest(postsByCategory.get(category.id) || [])),
      ),
  ]
}
