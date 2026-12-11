import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

export const SITE = {
  title: "Smith's SME",
  tagline: 'Strategy · Marketing · Execution',
  description:
    'บอกเล่าประสบการณ์การบริหาร SME ด้านกลยุทธ์ การตลาด และการลงมือทำ — plus notes on books, the economy, FTI and AI.',
  author: 'Smith Taweelerdniti',
  facebook: 'https://www.facebook.com/',
  photo: '/images/smith.jpg',
};

export const SECTIONS = {
  strategy: { name: 'Strategy', th: 'กลยุทธ์', color: '#D40920', text: '#FFFFFF', blurb: 'Blue oceans, new markets and where to play next.' },
  marketing: { name: 'Marketing', th: 'การตลาด', color: '#FAC901', text: '#111111', blurb: 'Brands, packaging, food trends and customers.' },
  execution: { name: 'Execution', th: 'การลงมือทำ', color: '#1356A2', text: '#FFFFFF', blurb: 'People, teams, family business and getting it done.' },
} as const;

export const TYPES = {
  essay: { name: 'Essay', plural: 'Essays', path: '/essays/' },
  note: { name: 'Note', plural: 'Notes', path: '/notes/' },
  book: { name: 'Book Note', plural: 'Book Notes', path: '/books/' },
} as const;

export const TOPICS = ['Business', 'Books', 'Economy', 'FTI', 'AI'];

export const LANG_LABEL = { th: 'TH', en: 'EN', both: 'TH · EN' } as const;

export const SERIES = {
  nithi: { name: 'เส้นทางนิธิฟู้ดส์', en: 'The Nithi Foods journey', blurb: 'จากแผงผักปากคลองตลาดสู่ผู้ผลิตเครื่องปรุงรสส่งออก รางวัล สถาบันวิจัยรสชาติ และบทเรียนระหว่างทาง' },
  sxsw: { name: 'SXSW และ Austin', en: 'SXSW & Austin', blurb: 'บันทึกจากงาน SXSW และเมืองพี่เมืองน้อง Austin–เชียงใหม่' },
  money: { name: 'Happy Money และเรื่องเงิน', en: 'Happy Money & personal finance', blurb: 'เรื่องเงิน การลงทุน และหนังสือ "เงินเดือนออกแล้วไปไหน?"' },
  trips: { name: 'ดูงานต่างประเทศ', en: 'Study trips', blurb: 'เดินดูงาน โรงงาน และตลาด จากจีน อินเดีย ญี่ปุ่น ยุโรป ไต้หวัน และมาเลเซีย' },
  fti: { name: 'สภาอุตสาหกรรมเชียงใหม่', en: 'FTI Chiang Mai', blurb: 'บทบาท แผนยุทธศาสตร์ และข้อเสนอเพื่อเศรษฐกิจเชียงใหม่และภาคเหนือ' },
  ai: { name: 'AI ในองค์กร', en: 'AI at work', blurb: 'ใช้ AI กับทีมจริงอย่างไร ให้ปลอดภัยและเกิดประโยชน์' },
} as const;
export type SeriesKey = keyof typeof SERIES;

export const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);

const byDate = (a: Post, b: Post) => b.data.date.valueOf() - a.data.date.valueOf();

/** Everything that is published, family posts included (used for page generation). */
export async function getAllPosts(): Promise<Post[]> {
  return (await getCollection('posts', ({ data }) => !data.draft)).sort(byDate);
}

/** Public lists: family posts are kept out and live under /family/. */
export async function getPosts(): Promise<Post[]> {
  return (await getAllPosts()).filter((p) => !p.data.family);
}

export async function getFamilyPosts(): Promise<Post[]> {
  return (await getAllPosts()).filter((p) => p.data.family);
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
