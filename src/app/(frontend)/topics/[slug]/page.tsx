import type { Metadata } from 'next'

import { CollectionArchive } from '@/components/CollectionArchive'
import { notFound } from 'next/navigation'
import { generateMeta } from '@/utilities/generateMeta'
import { getCachedTopicPageData, getCachedTopicsList } from '@/utilities/getTopics'
import { JsonLd } from '@/components/JsonLd'
import { breadcrumbNode, collectionPageNode, graph } from '@/utilities/structuredData'
import { isThinListing, THIN_PAGE_ROBOTS } from '@/utilities/thinPages'

export const revalidate = 3600

type Args = {
  params: Promise<{
    slug: string
  }>
}

export async function generateStaticParams() {
  const slugs = await getCachedTopicsList()()
  return slugs.map((slug) => ({ slug }))
}

export default async function TopicPage({ params }: Args) {
  const { slug } = await params
  const { posts, topic: tag } = await getCachedTopicPageData(slug)()
  if (!tag) notFound()

  return (
    <main className="pb-20 pt-12">
      <JsonLd
        data={graph(
          collectionPageNode({
            name: `${tag.title} – Research Topic`,
            path: `/topics/${slug}`,
            items: posts.map((post) => ({ name: post.title, path: `/posts/${post.slug}` })),
          }),
          breadcrumbNode([
            { name: 'Posts', path: '/posts' },
            { name: tag.title, path: `/topics/${slug}` },
          ]),
        )}
      />
      <section className="container mb-10">
        <h1 className="text-4xl font-semibold">Topic: {tag.title}</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          {posts.length === 1 ? 'One post' : `${posts.length} posts`} from NABI&apos;s computational
          neuroscience and NeuroAI study group on {tag.title}: paper discussions, tutorials and
          meeting summaries.
        </p>
      </section>
      <CollectionArchive posts={posts} />
    </main>
  )
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  const { posts, topic: tag } = await getCachedTopicPageData(slug)()
  const title = tag?.title || slug

  return generateMeta({
    robots: isThinListing(posts.length) ? THIN_PAGE_ROBOTS : undefined,
    description: `NABI posts on ${title}: computational neuroscience and NeuroAI deep dives, paper discussions and meeting summaries.`,
    path: `/topics/${slug}`,
    title: `${title} – Research Topic`,
  })
}
