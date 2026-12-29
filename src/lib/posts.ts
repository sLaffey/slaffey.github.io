import { getCollection, type CollectionEntry } from 'astro:content';
import sectionsData from '../data/sections.json';
import { categoryName, tagName } from './taxonomy';

export type Post = CollectionEntry<'posts'>;

export interface SectionMeta {
  path: string;
  name: string;
  description?: string;
}

export interface DirNode {
  path: string;
  name: string;
  description?: string;
  url: string;
  /** 直接位于该目录下的文章（含目录自身的 index 文章） */
  posts: Post[];
  children: DirNode[];
  /** 子树内的文章总数 */
  count: number;
}

const SECTION_MAP = new Map<string, SectionMeta>(
  (sectionsData as SectionMeta[]).map((s) => [s.path, s]),
);

export function sectionMeta(path: string): SectionMeta {
  const meta = SECTION_MAP.get(path);
  if (meta) return meta;
  return { path, name: path.split('/').pop() ?? path };
}

/** 文章的 URL 片段：目录下的 index.md 映射到目录本身。 */
export function postSlug(post: Post): string {
  return post.id.replace(/\/index$/, '');
}

export function postUrl(post: Post): string {
  return '/' + postSlug(post) + '/';
}

export function dirUrl(path: string): string {
  return '/' + path + '/';
}

/** 文章所属目录。index 文章属于它自己所在的目录。 */
export function postDir(post: Post): string {
  if (post.id.endsWith('/index')) return post.id.slice(0, -'/index'.length);
  const i = post.id.lastIndexOf('/');
  return i === -1 ? '' : post.id.slice(0, i);
}

export function isIndexPost(post: Post): boolean {
  return post.id.endsWith('/index');
}

export async function getAllPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => !data.draft);
  return posts.sort(
    (a, b) =>
      b.data.date.valueOf() - a.data.date.valueOf() || a.id.localeCompare(b.id),
  );
}

export function getActivePosts(posts: Post[]): Post[] {
  return posts.filter((p) => !p.data.archived);
}

/** 由文章集合推导目录树，导航不再需要手工维护。 */
export function buildTree(posts: Post[]): DirNode[] {
  const nodes = new Map<string, DirNode>();

  const ensure = (path: string): DirNode => {
    const existing = nodes.get(path);
    if (existing) return existing;
    const meta = sectionMeta(path);
    const node: DirNode = {
      path,
      name: meta.name,
      description: meta.description,
      url: dirUrl(path),
      posts: [],
      children: [],
      count: 0,
    };
    nodes.set(path, node);
    const parent = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
    if (parent) ensure(parent).children.push(node);
    return node;
  };

  for (const post of posts) {
    const dir = postDir(post);
    if (dir) ensure(dir).posts.push(post);
  }

  const countNode = (node: DirNode): number => {
    node.count =
      node.posts.length + node.children.reduce((sum, child) => sum + countNode(child), 0);
    return node.count;
  };

  const roots = [...nodes.values()].filter((n) => !n.path.includes('/'));
  const order = ['notes', 'tutorial', 'essays'];
  roots.sort((a, b) => {
    const ia = order.indexOf(a.path);
    const ib = order.indexOf(b.path);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.path.localeCompare(b.path);
  });
  roots.forEach(countNode);
  for (const node of nodes.values()) {
    node.children.sort((a, b) => {
      const aLegacy = a.path.endsWith('/legacy') ? 1 : 0;
      const bLegacy = b.path.endsWith('/legacy') ? 1 : 0;
      return aLegacy - bLegacy || a.path.localeCompare(b.path);
    });
  }
  return roots;
}

export function flattenTree(roots: DirNode[]): Map<string, DirNode> {
  const map = new Map<string, DirNode>();
  const walk = (nodes: DirNode[]) => {
    for (const node of nodes) {
      map.set(node.path, node);
      walk(node.children);
    }
  };
  walk(roots);
  return map;
}

export interface Crumb {
  label: string;
  href?: string;
}

/** 面包屑：目录层级 + 文章标题。 */
export function buildCrumbs(dir: string, title?: string): Crumb[] {
  const crumbs: Crumb[] = [{ label: '首页', href: '/' }];
  if (dir) {
    const parts = dir.split('/');
    let acc = '';
    for (const part of parts) {
      acc = acc ? acc + '/' + part : part;
      crumbs.push({ label: sectionMeta(acc).name, href: dirUrl(acc) });
    }
  }
  if (title) crumbs.push({ label: title });
  return crumbs;
}

export function formatDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

export function formatMonthDay(date: Date): string {
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return m + '-' + d;
}

/** 粗略估算阅读时长：中文按字数，英文按词数。 */
export function readingMinutes(post: Post): number {
  const body = post.body ?? '';
  const cjk = (body.match(/[\u4e00-\u9fff]/g) || []).length;
  const latin = (body.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9_]+/g) || []).length;
  return Math.max(1, Math.round((cjk + latin * 1.5) / 350));
}

/** 供搜索索引使用的纯文本：去掉 Markdown 记号与公式，保留代码内容。 */
export function plainText(body: string): string {
  return body
    .replace(/\x60\x60\x60[a-zA-Z0-9_-]*\n?/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]*\$/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_\x60~|-]/g, ' ')
    .replace(/&(emsp|nbsp|amp|lt|gt);/g, ' ')
    .replace(/\s+/g, ' ')
    // 公式被删掉后可能留下孤立的标点
    .replace(/\s+([，。；：、！？）】」])/g, '$1')
    .replace(/([（【「])\s+/g, '$1')
    .replace(/[，、；]\s*([。！？])/g, '$1')
    .trim();
}

export { categoryName, tagName };
