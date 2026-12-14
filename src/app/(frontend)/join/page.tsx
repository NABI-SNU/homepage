import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronRight, ExternalLink } from 'lucide-react'

import { JsonLd } from '@/components/JsonLd'
import type { HomePage as HomePageGlobal } from '@/payload-types'
import { getCachedAnnouncementsList } from '@/utilities/getAnnouncements'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { generateMeta } from '@/utilities/generateMeta'
import { breadcrumbNode, faqNode, graph } from '@/utilities/structuredData'

export const revalidate = 3600

const PAGE_TITLE = 'Join NABI – NeuroAI Study Group at SNU'
const PAGE_DESCRIPTION =
  'How to join NABI, the computational neuroscience and NeuroAI study group at Seoul National University College of Medicine: who can apply, what members do, and the latest recruitment notice.'

const RECRUITMENT_PATTERN = /recruit|모집/i

const isExternalHref = (href: string) => /^https?:\/\//i.test(href)

export default async function JoinPage() {
  const [homePageData, announcements] = await Promise.all([
    getCachedGlobal('homePage', 1)(),
    getCachedAnnouncementsList()(),
  ])
  const homePage = homePageData as HomePageGlobal
  const faqs = (homePage.faqs || []).filter((item) => item?.question && item?.answer)
  const recruitment = announcements.filter((item) =>
    RECRUITMENT_PATTERN.test(`${item.title} ${item.slug}`),
  )
  const latestRecruitment = recruitment[0]
  const applyCTA = homePage.joinPrimaryCTA?.url ? homePage.joinPrimaryCTA : null
  const faqGraph = faqNode(faqs)

  return (
    <main className="page-shell">
      <JsonLd
        data={graph(
          breadcrumbNode([{ name: 'Join', path: '/join' }]),
          ...(faqGraph ? [faqGraph] : []),
        )}
      />
      <section className="page-header container text-center">
        <p className="page-eyebrow">Recruitment</p>
        <h1 className="page-title-lg">Join NABI</h1>
        <p className="mx-auto mt-4 max-w-3xl text-lg leading-relaxed text-muted-foreground">
          NABI (Natural and Artificial Brain Intelligence) is a computational neuroscience and
          NeuroAI study group at Seoul National University College of Medicine. Members read and
          discuss papers at the intersection of neuroscience and artificial intelligence, build
          computational models, and present their work at an annual symposium.
        </p>
        {homePage.joinSubtitle && (
          <p className="mx-auto mt-3 max-w-3xl text-muted-foreground">{homePage.joinSubtitle}</p>
        )}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {applyCTA && (
            <Link
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary"
              href={applyCTA.url}
            >
              {applyCTA.label || 'Apply'}
              {isExternalHref(applyCTA.url) && <ExternalLink className="h-4 w-4" />}
            </Link>
          )}
          <Link
            className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-3 text-sm font-medium transition-colors hover:bg-muted"
            href="/contact"
          >
            Ask a question
          </Link>
        </div>
      </section>

      {latestRecruitment && (
        <section className="container section-gap">
          <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Latest recruitment notice
            </p>
            <h2 className="mt-2 text-2xl font-semibold">
              <Link className="hover:underline" href={`/announcements/${latestRecruitment.slug}`}>
                {latestRecruitment.title}
              </Link>
            </h2>
            {latestRecruitment.description && (
              <p className="mt-2 text-muted-foreground">{latestRecruitment.description}</p>
            )}
            <Link
              className="mt-4 inline-flex items-center gap-1 text-sm font-medium hover:underline"
              href={`/announcements/${latestRecruitment.slug}`}
            >
              Read the full notice <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      <section className="container section-gap">
        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
          <article className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-xl font-semibold">Foundations seminar</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              New members start with a seminar series on the basic theory of computational
              neuroscience. No prior research experience is required.
            </p>
            <Link className="mt-3 inline-block text-sm hover:underline" href="/seminars">
              See past seminars
            </Link>
          </article>
          <article className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-xl font-semibold">Paper discussions</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Regular meetings on NeuroAI papers, from reinforcement learning and neural coding to
              large-scale brain models, written up as posts and monthly news.
            </p>
            <Link className="mt-3 inline-block text-sm hover:underline" href="/posts">
              Read member posts
            </Link>
          </article>
          <article className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-xl font-semibold">Annual symposium</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Members develop computational models and present their work at the NABI symposium and
              at outside conferences.
            </p>
            <Link className="mt-3 inline-block text-sm hover:underline" href="/symposium">
              Visit the symposium
            </Link>
          </article>
        </div>
      </section>

      {faqs.length > 0 && (
        <section className="container section-gap">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-3xl font-semibold">Frequently asked questions</h2>
            <div className="mt-6 space-y-6">
              {faqs.map((item, index) => (
                <article key={`${item.question}-${index}`}>
                  <h3 className="text-lg font-semibold">{item.question}</h3>
                  <p className="mt-1 text-muted-foreground">{item.answer}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {recruitment.length > 1 && (
        <section className="container section-gap">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-2xl font-semibold">Earlier recruitment notices</h2>
            <ul className="mt-4 space-y-2">
              {recruitment.slice(1).map((item) => (
                <li key={item.id}>
                  <Link className="hover:underline" href={`/announcements/${item.slug}`}>
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </main>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return generateMeta({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: '/join',
  })
}
