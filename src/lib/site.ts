/** 站点级常量：标题、导航、评论配置都集中在这里。 */
export const SITE = {
  title: "Laffey's Blog",
  description: 'Laffey 的博客',
  url: 'https://laffey.top',
  author: 'Laffey',
  tagline: 'Low-Bit Computing and Algorithms.',
  intro: ['主要关注 LLM 量化、算法以及计算机基础知识，也会有个人随笔。'],
  repo: 'https://github.com/sLaffey/slaffey.github.io',
  nav: [
    { label: '首页', href: '/' },
    { label: '归档', href: '/archive/' },
    { label: '标签', href: '/tags/' },
    { label: '友链', href: '/links/' },
  ],
  /**
   * giscus 评论。mapping 用 pathname：评论线程跟随文章 URL，改标题不会丢评论。
   * 若想接回旧版按标题建立的讨论，把 mapping 改成 'title'。
   */
  giscus: {
    repo: 'sLaffey/slaffey.github.io',
    repoId: 'R_kgDONA8xWQ',
    category: 'Announcements',
    categoryId: 'DIC_kwDONA8xWc4Cm7S3',
    mapping: 'pathname',
  },
} as const;

export const LINKS: { name: string; url: string; description: string }[] = [
  {
    name: 'TTsdzb',
    url: 'https://blog.closure.cc/',
    description: '一些笔记和个人分享。',
  },
  {
    name: 'Star',
    url: 'https://invalidnamee.github.io/',
    description: '中国石油大学 ACMer。',
  },
];
