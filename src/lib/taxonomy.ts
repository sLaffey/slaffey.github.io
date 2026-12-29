/** 分类与标签的显示名。分类对应顶层目录，标签对应知识领域与主题。 */
export const CATEGORY_NAMES: Record<string, string> = {
  notes: '技术笔记',
  tutorial: '题解',
  essays: '随笔',
};

export const TAG_NAMES: Record<string, string> = {
  dp: '动态规划',
  graph: '图论',
  tree: '树论',
  'data-structure': '数据结构',
  math: '数学',
  greedy: '贪心',
  constructive: '构造',
  string: '字符串',
  search: '搜索',
  simulation: '模拟',
  geometry: '计算几何',
  crypto: '密码学',
  interactive: '交互题',
  tools: '工具',
  icpc: 'ICPC',
};

export function categoryName(slug: string): string {
  return CATEGORY_NAMES[slug] ?? slug;
}

export function tagName(slug: string): string {
  return TAG_NAMES[slug] ?? slug;
}
