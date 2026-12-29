import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE } from '../lib/site';
import { getAllPosts, getActivePosts, postUrl } from '../lib/posts';

export async function GET(context: APIContext) {
  const posts = getActivePosts(await getAllPosts());
  return rss({
    title: SITE.title,
    description: SITE.description,
    site: context.site ?? SITE.url,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.description ?? '',
      link: postUrl(post),
    })),
    customData: '<language>zh-CN</language>',
  });
}
