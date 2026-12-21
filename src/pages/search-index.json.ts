import type { APIRoute } from 'astro';
import { getAllPosts, postUrl, plainText, formatDate, categoryName } from '../lib/posts';

/** 构建期生成的站内搜索索引：只保留标题、分类、日期与纯文本正文。 */
export const GET: APIRoute = async () => {
  const posts = await getAllPosts();
  const index = posts.map((post) => ({
    url: postUrl(post),
    title: post.data.title,
    category: categoryName(post.data.category),
    date: formatDate(post.data.date),
    text: plainText(post.body ?? '').slice(0, 6000),
  }));
  return new Response(JSON.stringify(index), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
