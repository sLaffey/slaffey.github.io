/** 分类与标签的显示名。分类对应顶层目录，标签对应第二层目录。 */
export const CATEGORY_NAMES: Record<string, string> = {
  tutorial: '题解',
  notes: '算法笔记',
  diaries: '游记',
  ctf: 'CTF 笔记',
};

export const TAG_NAMES: Record<string, string> = {
  atcoder: 'AtCoder',
  codeforces: 'Codeforces',
  matiji: '码蹄集',
  virtual_participation: 'XCPC',
  legacy: 'Legacy',
};

export function categoryName(slug: string): string {
  return CATEGORY_NAMES[slug] ?? slug;
}

export function tagName(slug: string): string {
  return TAG_NAMES[slug] ?? slug;
}
