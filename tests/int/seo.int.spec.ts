import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { JsonLd } from '@/components/JsonLd'
import { trimSlug } from '@/hooks/trimSlug'
import { generateMeta } from '@/utilities/generateMeta'
import { getIndexNowKey, isIndexNowEnabled, pingIndexNow } from '@/utilities/indexNow'
import { isThinListing, isThinProfile } from '@/utilities/thinPages'
import { absoluteURL, getSiteURL } from '@/utilities/siteConfig'
import {
  articleNode,
  breadcrumbNode,
  faqNode,
  graph,
  organizationNode,
  personNode,
} from '@/utilities/structuredData'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('site URL helpers', () => {
  it('uses NEXT_PUBLIC_SERVER_URL without a trailing slash', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://nabilab.org/')
    expect(getSiteURL()).toBe('https://nabilab.org')
  })

  it('trims and encodes path segments once', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://nabilab.org')
    expect(absoluteURL('/posts/alignet ')).toBe('https://nabilab.org/posts/alignet')
    expect(absoluteURL('/posts/hello world')).toBe('https://nabilab.org/posts/hello%20world')
    expect(absoluteURL('/posts/hello%20world')).toBe('https://nabilab.org/posts/hello%20world')
    expect(absoluteURL('https://example.com/x')).toBe('https://example.com/x')
  })
})

describe('generateMeta', () => {
  it('suffixes the site name once and bypasses the layout title template', async () => {
    const meta = await generateMeta({ path: '/about', title: 'About NABI' })
    expect(meta.title).toEqual({ absolute: 'About NABI | NABI Labs' })
    expect(meta.alternates?.canonical).toBe('/about')
    expect(meta.openGraph).toMatchObject({ title: 'About NABI | NABI Labs', url: '/about' })
  })

  it('drops the site suffix when it would push the title past 60 characters', async () => {
    const long = 'Session 1: Linear Models, Dimension Reduction, and Deep Learning'
    const meta = await generateMeta({ path: '/seminars/x', title: long })
    expect(meta.title).toEqual({ absolute: long })
  })

  it('keeps absolute titles and clamps long descriptions on a word boundary', async () => {
    const meta = await generateMeta({
      absoluteTitle: true,
      description: 'word '.repeat(80),
      path: '/',
      title: 'NABI | Computational Neuroscience',
    })
    expect(meta.title).toEqual({ absolute: 'NABI | Computational Neuroscience' })
    expect(typeof meta.description).toBe('string')
    expect((meta.description as string).length).toBeLessThanOrEqual(160)
    expect(meta.description).toMatch(/word…$/)
  })

  it('falls back to the site description and trims canonical paths', async () => {
    const meta = await generateMeta({ path: '/posts/alignet ', title: 'AlignNet' })
    expect(meta.alternates?.canonical).toBe('/posts/alignet')
    expect(meta.description).toMatch(/NeuroAI/)
  })
})

describe('structured data', () => {
  it('links articles to people and the organization', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://nabilab.org')
    const node = articleNode({
      authors: [{ name: 'Jane Doe', slug: 'jane-doe' }, 12, null],
      datePublished: '2026-03-01T00:00:00.000Z',
      path: '/posts/example',
      title: 'Example',
      type: 'BlogPosting',
    })

    expect(node).toMatchObject({
      '@type': 'BlogPosting',
      author: [{ '@type': 'Person', name: 'Jane Doe', url: 'https://nabilab.org/people/jane-doe' }],
      dateModified: '2026-03-01T00:00:00.000Z',
      publisher: { '@id': 'https://nabilab.org/#organization' },
      url: 'https://nabilab.org/posts/example',
    })
  })

  it('falls back to the organization as author', () => {
    const node = articleNode({ path: '/wiki/x', title: 'X' })
    expect(node.author).toEqual({ '@id': expect.stringMatching(/#organization$/) })
  })

  it('builds full person nodes without empty fields', () => {
    const node = personNode({ name: 'Jane Doe', slug: 'jane-doe', socials: [] }, { full: true })
    expect(node).toMatchObject({ '@type': 'Person', memberOf: expect.any(Object) })
    expect(node).not.toHaveProperty('sameAs')
    expect(node).not.toHaveProperty('description')
  })

  it('prepends Home to breadcrumbs', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://nabilab.org')
    const node = breadcrumbNode([{ name: 'Join', path: '/join' }])
    expect(node.itemListElement).toEqual([
      { '@type': 'ListItem', item: 'https://nabilab.org/', name: 'Home', position: 1 },
      { '@type': 'ListItem', item: 'https://nabilab.org/join', name: 'Join', position: 2 },
    ])
  })

  it('omits FAQ pages without answered questions', () => {
    expect(faqNode([{ answer: '', question: 'Q?' }])).toBeNull()
    expect(faqNode([{ answer: 'A.', question: 'Q?' }])).toMatchObject({ '@type': 'FAQPage' })
  })

  it('renders JSON-LD that cannot break out of its script tag', () => {
    const html = renderToStaticMarkup(
      createElement(JsonLd, {
        data: graph(organizationNode(), { '@type': 'Thing', name: '</script><b>x</b>' }),
      }),
    )
    expect(html).toContain('type="application/ld+json"')
    expect(html).not.toContain('</script><b>')
    const json = html.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '')
    expect(JSON.parse(json)['@graph']).toHaveLength(2)
  })
})

describe('trimSlug hook', () => {
  it('trims and hyphenates whitespace in slugs', () => {
    const run = (slug: unknown) =>
      trimSlug({ data: { slug } } as never) as { slug?: unknown } | undefined
    expect(run('alignet ')?.slug).toBe('alignet')
    expect(run(' two  words ')?.slug).toBe('two-words')
    expect(run('clean')?.slug).toBe('clean')
    expect(run(undefined)?.slug).toBeUndefined()
  })
})

describe('IndexNow', () => {
  it('is disabled without a valid key', async () => {
    vi.stubEnv('INDEXNOW_KEY', '')
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    expect(getIndexNowKey()).toBeNull()
    expect(isIndexNowEnabled()).toBe(false)
    await pingIndexNow(['/posts/x'])
    expect(fetchSpy).not.toHaveBeenCalled()

    vi.stubEnv('INDEXNOW_KEY', 'bad key!')
    expect(getIndexNowKey()).toBeNull()
  })

  it('posts absolute URLs with the key location in production', async () => {
    vi.stubEnv('INDEXNOW_KEY', 'abcdef0123456789')
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://nabilab.org')
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 202 }))

    await pingIndexNow(['/posts/a', '/posts/a', '/news/b'])

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [url, init] = fetchSpy.mock.calls[0]!
    expect(url).toBe('https://api.indexnow.org/indexnow')
    expect(JSON.parse(String(init?.body))).toEqual({
      host: 'nabilab.org',
      key: 'abcdef0123456789',
      keyLocation: 'https://nabilab.org/indexnow-key.txt',
      urlList: ['https://nabilab.org/posts/a', 'https://nabilab.org/news/b'],
    })
  })
})

describe('thin page rules', () => {
  it('treats single-post listings as thin', () => {
    expect(isThinListing(0)).toBe(true)
    expect(isThinListing(1)).toBe(true)
    expect(isThinListing(2)).toBe(false)
  })

  it('treats profiles with neither a bio nor posts as thin', () => {
    expect(isThinProfile({ bio: '  ', postCount: 0 })).toBe(true)
    expect(isThinProfile({ bio: null, postCount: 1 })).toBe(false)
    expect(isThinProfile({ bio: 'Studies sleep.', postCount: 0 })).toBe(false)
  })
})
