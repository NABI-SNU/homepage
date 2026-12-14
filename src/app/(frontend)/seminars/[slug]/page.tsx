import type { Metadata } from 'next'

import React from 'react'

import { PayloadRedirects } from '@/components/PayloadRedirects'
import { ProgramActivityDetail } from '@/components/Program/ProgramActivityDetail'
import {
  getCachedActivityBySlugAndType,
  getCachedActivitySlugsByType,
} from '@/utilities/activityCache'
import { generateMeta } from '@/utilities/generateMeta'
import { JsonLd } from '@/components/JsonLd'
import { breadcrumbNode, eventNode, graph } from '@/utilities/structuredData'

export const revalidate = 3600

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export async function generateStaticParams() {
  const slugs = await getCachedActivitySlugsByType('seminar')()
  return slugs.map((slug) => ({ slug }))
}

export default async function SeminarDetailPage({ params: paramsPromise }: Args) {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug)
  const url = '/seminars/' + decodedSlug
  const entry = await getCachedActivityBySlugAndType({
    activityType: 'seminar',
    depth: 1,
    slug: decodedSlug,
  })()

  if (!entry) {
    return <PayloadRedirects url={url} />
  }

  return (
    <>
      <JsonLd
        data={graph(
          eventNode({
            date: entry.date,
            description: entry.description,
            image: entry.heroImage || entry.meta?.image,
            location: entry.location,
            path: url,
            recordingUrl: entry.recordingUrl,
            title: entry.title,
          }),
          breadcrumbNode([
            { name: 'Seminars', path: '/seminars' },
            { name: entry.title, path: url },
          ]),
        )}
      />
      <ProgramActivityDetail entry={entry} url={url} />
    </>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug)
  const entry = await getCachedActivityBySlugAndType({
    activityType: 'seminar',
    depth: 1,
    slug: decodedSlug,
  })()

  return generateMeta({
    description: entry?.description || 'NABI Foundations Seminar',
    doc: entry
      ? {
          meta: {
            description: entry.meta?.description || entry.description,
            image:
              entry.meta?.image && typeof entry.meta.image === 'object' ? entry.meta.image : null,
            title: entry.meta?.title || entry.title,
          },
          slug: ['seminars', decodedSlug],
          title: entry.title,
        }
      : null,
    path: `/seminars/${decodedSlug}`,
    title: entry?.title || 'Foundations Seminar',
  })
}
