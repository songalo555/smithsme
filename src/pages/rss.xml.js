import rss from '@astrojs/rss';
import { getPosts, SITE, postUrl, displayTitle } from '../lib/site';

export async function GET(context) {
  const posts = await getPosts();
  return rss({
    title: SITE.title,
    description: SITE.description,
    site: context.site,
    items: posts.map((p) => ({
      title: displayTitle(p),
      pubDate: p.data.date,
      description: p.data.description,
      link: postUrl(p),
      categories: [...p.data.topics, ...p.data.tags],
    })),
  });
}
