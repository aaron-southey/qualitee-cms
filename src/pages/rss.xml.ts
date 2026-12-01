import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getPosts } from '../lib/content';
import { SITE } from '../lib/site';

export const GET: APIRoute = async (context) => {
  const posts = await getPosts();
  return rss({
    title: `${SITE.name} insights`,
    description: SITE.description,
    site: context.site ?? SITE.url,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.excerpt,
      pubDate: p.data.date,
      link: `/insights/${p.id}`,
      categories: p.data.tags,
      author: p.data.author,
    })),
    customData: '<language>en-gb</language>',
  });
};
