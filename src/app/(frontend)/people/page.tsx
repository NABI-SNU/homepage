import type { Metadata } from 'next'
import { generateMeta } from '@/utilities/generateMeta'

import { PeopleDirectory } from '@/components/people/PeopleDirectory.client'
import Link from 'next/link'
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
      <PeopleDirectory people={people} />
      <MemberIndex people={people} />
    </main>
  )
}

/**
 * Every member across all years as plain links. The directory above shows one year at a time
 * (switched on the client), so without this, past members' profiles have no crawlable link.
 */
function MemberIndex({
  people,
}: {
  people: Array<{ id: number; name: string; slug?: string | null }>
}) {
  const members = people
    .filter((person) => person.slug?.trim() && person.name?.trim())
    .sort((left, right) => left.name.localeCompare(right.name))

  if (members.length === 0) return null

  return (
    <section className="container mt-16">
      <details className="rounded-2xl border border-border/70 bg-card/30 p-5">
        <summary className="cursor-pointer text-sm font-medium text-muted-foreground">
          All members, all years ({members.length})
        </summary>
        <ul className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {members.map((person) => (
            <li key={person.id}>
              <Link className="hover:underline" href={`/people/${person.slug!.trim()}`}>
                {person.name}
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </section>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return generateMeta({
    path: '/people',
    title: 'Members – Computational Neuroscience & NeuroAI',
    description:
      'Meet the members of NABI, the computational neuroscience and NeuroAI study group at Seoul National University: research interests, roles and profiles.',
  })
}
