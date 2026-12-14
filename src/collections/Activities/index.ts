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
import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'
import { slugField } from 'payload'

import { adminOnly } from '@/access/adminOnly'
import { adminOrPublished } from '@/access/adminOrPublished'
import { hideFromNonAdmins } from '@/access/hideFromNonAdmins'
import { Banner } from '@/blocks/Banner/config'
import { Code } from '@/blocks/Code/config'
import { MediaBlock } from '@/blocks/MediaBlock/config'
import { YouTubeEmbed } from '@/blocks/YouTubeEmbed/config'
import { referenceFields } from '@/fields/referenceFields'
import { getActivityPreviewPath, type ActivityType } from '@/utilities/activityURL'
import {
  ensureSymposiumExistsBeforeChange,
  ensureSymposiumExistsBeforeDelete,
} from './hooks/ensureSymposiumExists'
import { revalidateActivities, revalidateActivitiesDelete } from './hooks/revalidateActivities'
import { trimSlug } from '@/hooks/trimSlug'

const activityRichTextEditor = lexicalEditor({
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
})

export const Activities: CollectionConfig<'activities'> = {
  slug: 'activities',
  access: {
    create: adminOnly,
    delete: adminOnly,
    read: adminOrPublished,
    update: adminOnly,
  },
  defaultPopulate: {
    title: true,
    slug: true,
    description: true,
    activityType: true,
    date: true,
    location: true,
    heroImage: true,
    relatedPosts: true,
    relatedResearch: true,
    recordingUrl: true,
    bookChapters: true,
    meta: {
      image: true,
      description: true,
      title: true,
    },
  },
  admin: {
    defaultColumns: ['title', 'activityType', 'date', 'slug', 'updatedAt'],
    hidden: hideFromNonAdmins,
    livePreview: {
      url: ({ data }) =>
        getActivityPreviewPath({
          activityType: data?.activityType as ActivityType | undefined,
          slug: data?.slug as string | undefined,
        }),
    },
    preview: (data) =>
      getActivityPreviewPath({
        activityType: data?.activityType as ActivityType | undefined,
        slug: data?.slug as string | undefined,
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
      name: 'activityType',
      type: 'select',
      required: true,
      index: true,
      defaultValue: 'conference',
      options: [
        {
          label: 'Symposium',
          value: 'symposium',
        },
        {
          label: 'Conference',
          value: 'conference',
        },
        {
          label: 'Seminar',
          value: 'seminar',
        },
      ],
    },
    {
      name: 'description',
      type: 'textarea',
    },
    {
      name: 'date',
      type: 'date',
      required: true,
      index: true,
      admin: {
        date: {
          pickerAppearance: 'dayAndTime',
        },
      },
    },
    {
      name: 'location',
      type: 'text',
    },
    {
      name: 'recordingUrl',
      type: 'text',
      admin: {
        condition: (data) => data?.activityType === 'seminar',
        description:
          'YouTube link to the session recording (youtu.be/... or youtube.com/watch?v=...).',
      },
    },
    {
      name: 'bookChapters',
      type: 'array',
      admin: {
        condition: (data) => data?.activityType === 'seminar',
        description: 'Chapters of the NABI book (book.nabilab.org) covered in this seminar.',
        initCollapsed: true,
      },
      fields: [
        {
          name: 'label',
          type: 'text',
          required: true,
        },
        {
          name: 'url',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'heroImage',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'content',
      type: 'richText',
      required: true,
      editor: activityRichTextEditor,
    },
    {
      name: 'relatedPosts',
      type: 'relationship',
      hasMany: true,
      relationTo: 'posts',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'relatedResearch',
      type: 'relationship',
      hasMany: true,
      relationTo: 'research',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'references',
      type: 'array',
      fields: referenceFields,
    },
    {
      name: 'meta',
      type: 'group',
      label: 'SEO',
      fields: [
        OverviewField({
          titlePath: 'meta.title',
          descriptionPath: 'meta.description',
          imagePath: 'meta.image',
        }),
        MetaTitleField({ hasGenerateFn: true }),
        MetaImageField({ relationTo: 'media' }),
        MetaDescriptionField({}),
        PreviewField({
          hasGenerateFn: true,
          titlePath: 'meta.title',
          descriptionPath: 'meta.description',
        }),
      ],
    },
    slugField(),
  ],
  hooks: {
    beforeValidate: [trimSlug],
    afterChange: [revalidateActivities],
    afterDelete: [revalidateActivitiesDelete],
    beforeChange: [ensureSymposiumExistsBeforeChange],
    beforeDelete: [ensureSymposiumExistsBeforeDelete],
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
