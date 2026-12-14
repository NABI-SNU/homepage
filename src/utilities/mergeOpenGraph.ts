import type { Metadata } from 'next'
import { getServerSideURL } from './getURL'
import { SITE } from './siteConfig'

const defaultOpenGraph: Metadata['openGraph'] = {
  type: 'website',
  description: SITE.description,
  images: [
    {
      url: `${getServerSideURL()}${SITE.ogImagePath}`,
    },
  ],
  locale: SITE.locale,
  siteName: SITE.name,
  title: `${SITE.name} | ${SITE.tagline}`,
}

export const mergeOpenGraph = (og?: Metadata['openGraph']): Metadata['openGraph'] => {
  return {
    ...defaultOpenGraph,
    ...og,
    images: og?.images ? og.images : defaultOpenGraph.images,
  }
}
