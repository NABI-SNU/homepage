import { getServerSideSitemapIndex } from 'next-sitemap'

import { getSiteURL } from '@/utilities/siteConfig'

export async function GET() {
  const siteURL = getSiteURL()

  return getServerSideSitemapIndex([`${siteURL}/site-sitemap.xml`, `${siteURL}/posts-sitemap.xml`])
}
