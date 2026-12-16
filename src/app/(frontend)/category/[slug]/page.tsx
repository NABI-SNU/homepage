import type { Metadata } from 'next'

import { CollectionArchive } from '@/components/CollectionArchive'
import { PageRange } from '@/components/PageRange'
import { Pagination } from '@/components/Pagination'
import {
  getCachedCategoryBySlug,
  getCachedCategoryPostsPage,
  POSTS_PER_PAGE,
} from '@/utilities/getPosts'
import { generateMeta } from '@/utilities/generateMeta'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import { breadcrumbNode, collectionPageNode, graph } from '@/utilities/structuredData'
import { isThinListing, THIN_PAGE_ROBOTS } from '@/utilities/thinPages'

export const revalidate = 3600

// Rendered on first request, then cached and revalidated like the other archive pages.
export async function generateStaticParams() {
  return []
}

type Args = {
  params: Promise<{
    slug: string
  }>
}

export default async function CategoryPage({ params }: Args) {
  const { slug } = await params
  const categoryPosts = await getCachedCategoryPostsPage({
    limit: POSTS_PER_PAGE,
    page: 1,
    slug,
  })()

  if (!categoryPosts) notFound()

  const { category, posts } = categoryPosts

  return (
    <main className="pb-20 pt-12">
      <JsonLd
        data={graph(
          collectionPageNode({
            name: `${category.title} – Posts`,
            path: `/category/${slug}`,
            items: posts.docs.map((post) => ({ name: post.title, path: `/posts/${post.slug}` })),
          }),
          breadcrumbNode([
            { name: 'Posts', path: '/posts' },
            { name: category.title, path: `/category/${slug}` },
          ]),
        )}
      />
      <section className="container mb-10">
        <h1 className="text-4xl font-semibold">Category: {category.title}</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          {posts.totalDocs === 1 ? 'One post' : `${posts.totalDocs} posts`} in {category.title} from
          NABI, the computational neuroscience and NeuroAI study group at Seoul National University.
        </p>
      </section>

      <div className="container mb-8">
        <PageRange
          collection="posts"
          currentPage={posts.page}
          limit={POSTS_PER_PAGE}
          totalDocs={posts.totalDocs}
        />
      </div>

      <CollectionArchive posts={posts.docs} />

      <div className="container">
        {posts.totalPages > 1 && posts.page && (
          <Pagination
            page={posts.page}
            pathPrefix={`/category/${category.slug}`}
            totalPages={posts.totalPages}
          />
        )}
      </div>
    </main>
  )
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  const [category, firstPage] = await Promise.all([
    getCachedCategoryBySlug(slug)(),
    getCachedCategoryPostsPage({ limit: POSTS_PER_PAGE, page: 1, slug })(),
  ])
  const title = category?.title || slug

  return generateMeta({
    robots: isThinListing(firstPage?.posts.totalDocs || 0) ? THIN_PAGE_ROBOTS : undefined,
    description: `NABI posts filed under ${title}: computational neuroscience and NeuroAI deep dives, paper discussions and meeting summaries.`,
    path: `/category/${slug}`,
    title: `${title} – NeuroAI Posts`,
  })
}
