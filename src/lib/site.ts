/** 站点级常量：标题、导航、评论配置都集中在这里。 */
export const SITE = {
  title: "Laffey's Blog",
  description: 'Laffey 的博客：算法学习笔记、题解与游记。',
  url: 'https://laffey.top',
  author: 'Laffey',
  tagline: 'Algorithms and Programming',
  intro: ['Laffey 的博客。', '在这里你可以找到算法学习笔记、题解、乱搞的文章。'],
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
    description: '技术分享为主的博客，同时也有 Evil ARG 全解析。',
  },
  {
    name: 'Star',
    url: 'https://invalidnamee.github.io/',
    description: '中国石油大学 ACMer，目前主要更新内容为训练赛题解。',
  },
];
