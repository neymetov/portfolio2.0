import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Only the blog lives in a content collection (it needs Markdoc). Projects and site texts are plain JSON read in lib/.
const colour = z.string().regex(/^#[0-9a-fA-F]{3,6}$/);

const posts = defineCollection({
  loader: glob({ pattern: '*.mdoc', base: './src/data/posts' }),
  schema: z.object({
    title: z.string(),
    status: z.enum(['draft', 'ready']).default('draft'),
    description: z.string().default(''),
    publishedAt: z.coerce.date(),
    updatedAt: z.coerce.date().nullish(),
    topic: z.enum(['Design systems', 'Teams', 'Process', 'Craft']).default('Design systems'),
    cover: z.string().nullish(),
    coverAlt: z.string().nullish(),
    shareImage: z.string().nullish(),
    theme: z
      .object({
        discriminant: z.enum(['light', 'dark', 'custom']),
        value: z.object({ frame: colour, bg: colour, text: colour, accent: colour }).nullish(),
      })
      .nullish(),
    relatedProject: z.string().nullish(),
    lang: z.enum(['en', 'az']).default('en'),
    translationOf: z.string().nullish(),
  }),
});

export const collections = { posts };
