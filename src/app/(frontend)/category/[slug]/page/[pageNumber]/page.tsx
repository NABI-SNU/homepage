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

export const revalidate = 3600

// Rendered on first request, then cached and revalidated like the other archive pages.
export async function generateStaticParams() {
  return []
}

type Args = {
  params: Promise<{
    pageNumber: string
    slug: string
  }>
}

export default async function CategoryPagePaginated({ params }: Args) {
  const { pageNumber, slug } = await params
  const sanitizedPageNumber = Number(pageNumber)

  if (!Number.isInteger(sanitizedPageNumber) || sanitizedPageNumber < 1) notFound()

  const categoryPosts = await getCachedCategoryPostsPage({
    limit: POSTS_PER_PAGE,
    page: sanitizedPageNumber,
    slug,
  })()

  if (!categoryPosts) notFound()

  const { category, posts } = categoryPosts

  if (posts.totalPages > 0 && sanitizedPageNumber > posts.totalPages) notFound()

  return (
    <main className="pb-20 pt-12">
      <section className="container mb-10">
        <h1 className="text-4xl font-semibold">Category: {category.title}</h1>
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
  const { pageNumber, slug } = await params
  const category = await getCachedCategoryBySlug(slug)()
  const title = category?.title || slug

  return generateMeta({
    description: `NABI posts filed under ${title}, page ${pageNumber}: computational neuroscience and NeuroAI deep dives and meeting summaries.`,
    path: `/category/${slug}/page/${pageNumber}`,
    title: `${title} – NeuroAI Posts, Page ${pageNumber}`,
  })
}
