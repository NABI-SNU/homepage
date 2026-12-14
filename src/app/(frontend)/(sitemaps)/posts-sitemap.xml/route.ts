import { unstable_cache } from 'next/cache'
import { getServerSideSitemap } from 'next-sitemap'

import { getPostsSitemapEntries } from '@/utilities/sitemapEntries'

const getPostsSitemap = unstable_cache(getPostsSitemapEntries, ['posts-sitemap-v2'], {
  tags: ['posts-sitemap'],
})

export async function GET() {
  return getServerSideSitemap(await getPostsSitemap())
}
