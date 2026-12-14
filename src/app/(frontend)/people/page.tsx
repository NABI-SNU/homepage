import type { Metadata } from 'next'
import { generateMeta } from '@/utilities/generateMeta'

import { PeopleDirectory } from '@/components/people/PeopleDirectory.client'
import { Suspense } from 'react'
import { getCachedPeopleList } from '@/utilities/getPeople'

export const revalidate = 3600

export default async function PeoplePage() {
  const people = await getCachedPeopleList()()

  return (
    <main className="page-shell">
      <section className="page-header container text-center">
        <p className="page-eyebrow">People</p>
        <h1 className="page-title-lg">Meet our Members</h1>
      </section>
      <Suspense fallback={<PeopleDirectoryFallback />}>
        <PeopleDirectory people={people} />
      </Suspense>
    </main>
  )
}

function PeopleDirectoryFallback() {
  return (
    <section className="container mt-10">
      <p className="text-sm text-muted-foreground">Loading directory...</p>
    </section>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return generateMeta({
    path: '/people',
    title: 'Members – Computational Neuroscience & NeuroAI at SNU',
    description:
      'Meet the members of NABI, the computational neuroscience and NeuroAI study group at Seoul National University: research interests, roles and profiles.',
  })
}
