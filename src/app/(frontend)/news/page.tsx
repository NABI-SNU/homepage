import type { Metadata } from 'next'
import { generateMeta } from '@/utilities/generateMeta'

import { NewsArchive } from '@/components/NewsArchive'
import { getCachedNewsArchiveDataset } from '@/utilities/getNews'
import React from 'react'

export const revalidate = 3600

export default async function NewsPage() {
  const archive = await getCachedNewsArchiveDataset()()

  return <NewsArchive activeYear={archive.years[0] ?? null} archive={archive} />
}

export async function generateMetadata(): Promise<Metadata> {
  return generateMeta({
    path: '/news',
    title: 'NeuroAI News – Monthly Paper Highlights',
    description:
      'Monthly highlights of computational neuroscience and NeuroAI research: curated papers and resources selected by NABI at Seoul National University.',
  })
}
