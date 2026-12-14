import { unstable_cache } from 'next/cache'
import { getServerSideSitemap } from 'next-sitemap'

import { getSiteSitemapEntries } from '@/utilities/sitemapEntries'

const getSiteSitemap = unstable_cache(getSiteSitemapEntries, ['site-sitemap-v2'], {
  tags: ['site-sitemap'],
})

export async function GET() {
  return getServerSideSitemap(await getSiteSitemap())
}
