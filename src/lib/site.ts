import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

export const SITE = {
  title: "Smith's SME",
  tagline: 'Strategy · Marketing · Execution',
  description:
    'บอกเล่าประสบการณ์การบริหาร SME ด้านกลยุทธ์ การตลาด และการลงมือทำ — plus notes on books, the economy, FTI and AI.',
  author: 'Smith Taweelerdniti',
  facebook: 'https://www.facebook.com/',
  photo: '/images/smith.svg', // replace with /images/smith.jpg once you add your photo
};

export const SECTIONS = {
  strategy: { name: 'Strategy', th: 'กลยุทธ์', color: '#FFD23F', blurb: 'Blue oceans, new markets and where to play next.' },
  marketing: { name: 'Marketing', th: 'การตลาด', color: '#FF6B4A', blurb: 'Brands, packaging, food trends and customers.' },
  execution: { name: 'Execution', th: 'การลงมือทำ', color: '#3AB0FF', blurb: 'People, teams, family business and getting it done.' },
} as const;

export const TYPES = {
  essay: { name: 'Essay', plural: 'Essays', path: '/essays/' },
  note: { name: 'Note', plural: 'Notes', path: '/notes/' },
  book: { name: 'Book Note', plural: 'Book Notes', path: '/books/' },
} as const;

export const TOPICS = ['Business', 'Books', 'Economy', 'FTI', 'AI'];

export const LANG_LABEL = { th: 'TH', en: 'EN', both: 'TH · EN' } as const;

export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const postUrl = (p: Post) => `/posts/${p.id}/`;

export const slugify = (s: string) =>
  s.trim().toLowerCase().replace(/[\s/]+/g, '-').replace(/[^\p{L}\p{M}\p{N}-]/gu, '').replace(/-+/g, '-');

export function formatDate(d: Date) {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Thai has no spaces between words, so estimate from characters (~1,000 a minute). */
export function readingMinutes(body = '') {
  const text = body.replace(/!\[[^\]]*\]\([^)]*\)|<[^>]+>|[#*_>\[\]()\\]/g, '');
  return Math.max(1, Math.round(text.length / 1000));
}

export function displayTitle(p: Post) {
  if (p.data.title) return p.data.title;
  const first = (p.body || '').replace(/\s+/g, ' ').trim();
  return first.length > 60 ? first.slice(0, 60) + '…' : first;
}
