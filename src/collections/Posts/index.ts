import type { CollectionConfig } from 'payload'

import {
  BlocksFeature,
  EXPERIMENTAL_TableFeature,
  FixedToolbarFeature,
  HeadingFeature,
  HorizontalRuleFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

import { adminOnly } from '../../access/adminOnly'
import { adminOrLinkedPerson } from '../../access/adminOrLinkedPerson'
import { adminOrAuthoredPost } from '../../access/adminOrAuthoredPost'
import { authoredOrPublishedPost } from '../../access/authoredOrPublishedPost'
import { Banner } from '../../blocks/Banner/config'
import { Code } from '../../blocks/Code/config'
import { MediaBlock } from '../../blocks/MediaBlock/config'
import { YouTubeEmbed } from '../../blocks/YouTubeEmbed/config'
import { referenceFields } from '../../fields/referenceFields'
import { generatePreviewPath } from '../../utilities/generatePreviewPath'
import { ensurePostAuthors } from './hooks/ensurePostAuthors'
import { revalidateDelete, revalidatePost } from './hooks/revalidatePost'

import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'
import { slugField } from 'payload'
import { trimSlug } from '@/hooks/trimSlug'
import { indexNowAfterChange } from '@/hooks/indexNow'

export const Posts: CollectionConfig<'posts'> = {
  slug: 'posts',
  access: {
    create: adminOrLinkedPerson,
    delete: adminOnly,
    read: authoredOrPublishedPost,
    update: adminOrAuthoredPost,
  },
  defaultPopulate: {
    title: true,
    slug: true,
    excerpt: true,
    categories: true,
    tags: true,
    authors: true,
    publishedAt: true,
    meta: {
      image: true,
      description: true,
    },
  },
  admin: {
    defaultColumns: ['title', 'slug', 'updatedAt'],
    livePreview: {
      url: ({ data, req }) =>
        generatePreviewPath({
          slug: data?.slug,
          collection: 'posts',
          req,
        }),
    },
    preview: (data, { req }) =>
      generatePreviewPath({
        slug: data?.slug as string,
        collection: 'posts',
        req,
      }),
    useAsTitle: 'title',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'excerpt',
      type: 'textarea',
    },
    {
      type: 'tabs',
      tabs: [
        {
          fields: [
            {
              name: 'heroImage',
              type: 'upload',
              relationTo: 'media',
            },
            {
              name: 'content',
              type: 'richText',
              editor: lexicalEditor({
                features: ({ rootFeatures }) => {
                  return [
                    ...rootFeatures,
                    HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4'] }),
                    BlocksFeature({ blocks: [Banner, Code, MediaBlock, YouTubeEmbed] }),
                    EXPERIMENTAL_TableFeature(),
                    FixedToolbarFeature(),
                    InlineToolbarFeature(),
                    HorizontalRuleFeature(),
                  ]
                },
              }),
              label: false,
              required: true,
            },
          ],
          label: 'Content',
        },
        {
          fields: [
            {
              name: 'relatedPosts',
              type: 'relationship',
              admin: {
                position: 'sidebar',
              },
              filterOptions: ({ id }) => {
                return {
                  id: {
                    not_in: [id],
                  },
                }
              },
              hasMany: true,
              relationTo: 'posts',
            },
            {
              name: 'categories',
              type: 'relationship',
              admin: {
                position: 'sidebar',
              },
              hasMany: true,
              relationTo: 'categories',
            },
            {
              name: 'tags',
              type: 'relationship',
              hasMany: true,
              relationTo: 'tags',
              admin: {
                description: 'Includes shared tags and topics synced from member research fields.',
              },
            },
            {
              name: 'authors',
              type: 'relationship',
              hasMany: true,
              relationTo: 'users',
            },
            {
              name: 'legacyPath',
              type: 'text',
              admin: {
                readOnly: true,
                description: 'Original Astro path used to generate redirects during migration.',
              },
            },
          ],
          label: 'Meta',
        },
        {
          label: 'References',
          fields: [
            {
              name: 'references',
              type: 'array',
              fields: referenceFields,
            },
          ],
        },
        {
          name: 'meta',
          label: 'SEO',
          fields: [
            OverviewField({
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
              imagePath: 'meta.image',
            }),
            MetaTitleField({
              hasGenerateFn: true,
            }),
            MetaImageField({
              relationTo: 'media',
            }),
            MetaDescriptionField({}),
            PreviewField({
              hasGenerateFn: true,
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
            }),
          ],
        },
      ],
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: {
        date: {
          pickerAppearance: 'dayAndTime',
        },
        position: 'sidebar',
      },
      hooks: {
        beforeChange: [
          ({ siblingData, value }) => {
            if (siblingData._status === 'published' && !value) {
              return new Date()
            }
            return value
          },
        ],
      },
    },
    slugField(),
  ],
  hooks: {
    afterChange: [revalidatePost, indexNowAfterChange('/posts')],
    afterDelete: [revalidateDelete],
    beforeValidate: [trimSlug, ensurePostAuthors],
  },
  versions: {
    drafts: {
      // Persist the draft a few seconds after each change. A deployment going live mid-edit
      // forces a full page reload (Next.js's deployment-skew handling, no Skew Protection on
      // the Hobby plan), so this bounds what an editor can lose to the last few seconds.
      autosave: { interval: 3000 },
      schedulePublish: true,
    },
    maxPerDoc: 50,
  },
}
