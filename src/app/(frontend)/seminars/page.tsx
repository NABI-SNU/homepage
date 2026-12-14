import type { Metadata } from 'next'
import { generateMeta } from '@/utilities/generateMeta'

import React from 'react'

import { ProgramArchive } from '@/components/Program/ProgramArchive'
import { getCachedProgramActivities } from '@/utilities/activityCache'

export const revalidate = 3600

export default async function SeminarsPage() {
  const activities = await getCachedProgramActivities()()

  return <ProgramArchive activities={activities} />
}

export async function generateMetadata(): Promise<Metadata> {
  return generateMeta({
    path: '/seminars',
    title: 'Foundations Seminar – Computational Neuroscience & NeuroAI',
    description:
      'The NABI Foundations Seminar on computational neuroscience and NeuroAI: session recordings and the matching chapters of the NABI book.',
  })
}
