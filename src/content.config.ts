import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string().optional(),            // notes can skip the title
    date: z.coerce.date(),
    type: z.enum(['essay', 'note', 'book']).default('essay'),
    section: z.enum(['strategy', 'marketing', 'execution']).optional(),
    lang: z.enum(['th', 'en', 'both']).default('th'),
    topics: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    description: z.string().optional(),
    cover: z.string().optional(),
    translationKey: z.string().optional(),   // same key = Thai & English versions of one post
    book: z.string().optional(),
    bookAuthor: z.string().optional(),
    legacyUrl: z.string().optional(),
    rating: z.number().int().min(1).max(3).default(2), // 3 = read first, 2 = regular, 1 = archive
    series: z.string().optional(),           // key from SERIES in src/lib/site.ts
    family: z.boolean().default(false),      // kept off the home page and general lists; lives under /family/
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
