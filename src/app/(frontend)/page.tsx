import type { Metadata } from 'next'
import { generateMeta } from '@/utilities/generateMeta'
import { SITE } from '@/utilities/siteConfig'

import Link from 'next/link'
import Image from 'next/image'
import { ChevronRight, ExternalLink } from 'lucide-react'

import { getCachedGlobal } from '@/utilities/getGlobals'
import type { HomePage as HomePageGlobal } from '@/payload-types'
import heroImage from '@/assets/images/hero-image.png'
import { JsonLd } from '@/components/JsonLd'
import { faqNode, graph } from '@/utilities/structuredData'

const isExternalHref = (href?: string | null) =>
  typeof href === 'string' && (href.startsWith('http://') || href.startsWith('https://'))

export default async function HomePage() {
  const homePageData = await getCachedGlobal('homePage', 2)()
  const homePage = homePageData as HomePageGlobal
  const missionItems = (homePage.faqs || []).slice(0, 4)
  const title = homePage.heroTitle?.trim() || ''
  const hasNabiPrefix = title.toUpperCase().startsWith('NABI')
  const titleRemainder = hasNabiPrefix ? title.slice(4).trimStart() : ''

  return (
    <main className="page-shell-wide">
      <JsonLd data={faqNode(homePage.faqs || []) ? graph(faqNode(homePage.faqs || [])) : null} />
      <section className="page-header container">
        <div className="mx-auto max-w-4xl text-center">
          <p className="page-eyebrow text-foreground/90">{homePage.heroTagline}</p>
          <h1 className="mt-2 text-5xl font-semibold leading-tight md:text-7xl">
            {hasNabiPrefix ? (
              <>
                <span className="bg-linear-to-r from-[#8d46e7] to-primary bg-clip-text text-transparent">
                  NABI
                </span>{' '}
                {titleRemainder}
              </>
            ) : (
              title
            )}
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-xl leading-relaxed text-muted-foreground">
            {homePage.heroSubtitle}
          </p>

          <div className="mx-auto mt-8 grid w-full max-w-md grid-cols-2 gap-3 sm:max-w-xl">
            {/* CTA urls are unset until the Home Page global is first saved (e.g. a fresh DB) */}
            {homePage.primaryCTA?.url && (
              <Link
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary sm:px-8 sm:text-base"
                href={homePage.primaryCTA.url}
              >
                {homePage.primaryCTA.label}
                {isExternalHref(homePage.primaryCTA.url) && <ExternalLink className="h-4 w-4" />}
              </Link>
            )}
            {homePage.secondaryCTA?.url && (
              <Link
                className="inline-flex w-full items-center justify-center rounded-full border border-border px-4 py-3 text-sm font-medium transition-colors hover:bg-muted sm:px-8 sm:text-base"
                href={homePage.secondaryCTA.url}
              >
                {homePage.secondaryCTA.label}
              </Link>
            )}
          </div>
        </div>

        <div className="mx-auto mt-10 w-full max-w-4xl lg:max-w-5xl">
          <Image
            alt="Nodes of the Artificial Brain"
            className="h-auto w-full object-cover"
            placeholder="blur"
            priority
            sizes="(min-width: 1024px) 1024px, 100vw"
            src={heroImage}
          />
        </div>
      </section>

      {missionItems.length > 0 && (
        <section className="container page-header section-gap-lg">
          <div className="mx-auto max-w-4xl text-center">
            <p className="page-eyebrow text-foreground/90">Frequently Asked Questions</p>
            <h2 className="mt-2 text-4xl font-semibold leading-tight md:text-5xl">
              Learn more about NABI and how the community operates.
            </h2>
          </div>

          <div className="mx-auto mt-12 grid max-w-6xl gap-x-12 gap-y-12 md:grid-cols-2">
            {missionItems.map((faq, index) => (
              <article className="text-left" key={`${faq.question}-${index}`}>
                <h3 className="flex items-start justify-start gap-2 text-3xl font-semibold leading-tight">
                  <ChevronRight className="mt-2 h-5 w-5 shrink-0 text-primary" />
                  <span>{faq.question}</span>
                </h3>
                <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{faq.answer}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="containerpage-header section-gap-lg">
        <div className="mx-auto max-w-4xl rounded-xl border border-border/70 bg-card/25 px-6 py-10 text-center shadow-sm md:px-10">
          <h2 className="text-5xl font-semibold leading-tight md:text-6xl">{homePage.joinTitle}</h2>
          {homePage.joinSubtitle && (
            <p className="mx-auto mt-4 max-w-3xl text-xl leading-relaxed text-muted-foreground">
              {homePage.joinSubtitle}
            </p>
          )}
          <div className="mx-auto mt-8 grid w-full max-w-md grid-cols-2 gap-3 sm:max-w-xl">
            {homePage.joinPrimaryCTA?.url && (
              <Link
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary sm:px-8 sm:text-base"
                href={homePage.joinPrimaryCTA.url}
              >
                {homePage.joinPrimaryCTA.label}
                {isExternalHref(homePage.joinPrimaryCTA.url) && (
                  <ExternalLink className="h-4 w-4" />
                )}
              </Link>
            )}
            {homePage.joinSecondaryCTA?.url && (
              <Link
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border px-4 py-3 text-sm font-medium transition-colors hover:bg-muted sm:px-8 sm:text-base"
                href={homePage.joinSecondaryCTA.url}
              >
                {homePage.joinSecondaryCTA.label}
              </Link>
            )}
          </div>
          <Link
            className="mt-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline"
            href="/join"
          >
            Who can join and how membership works
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return generateMeta({
    absoluteTitle: true,
    path: '/',
    title: 'NABI | Computational Neuroscience & NeuroAI Study Group at SNU',
    description: SITE.description,
  })
}
