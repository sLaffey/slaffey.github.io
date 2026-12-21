#!/usr/bin/env node
/**
 * 一次性迁移脚本：把 docsify 的 docs/ 目录迁移为 Astro 内容集合。
 *
 *   node scripts/migrate.mjs            # 迁移
 *   node scripts/migrate.mjs --clean    # 先清空目标目录再迁移
 *
 * 做的事情：
 *   1. 每篇 Markdown 补 frontmatter：title（取 H1）、date / updated（git 首次 / 最近提交）、
 *      category 与 tags（目录层级）、description（首个正文段落）。
 *   2. 正文去掉已被 frontmatter 取代的首个 H1，去掉段首的 &emsp; 缩进，
 *      并把相对路径图片改写为 /images/xxx（同时复制到 public/images）。
 *   3. 目录说明页（README.md）分两类：正文以 "# " 开头的作为目录文章保留，
 *      只有一句话的占位页丢弃，文字降级为目录描述。
 *   4. 从旧 _sidebar.md 提取目录显示名，写入 src/data/sections.json。
 */
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'docs');
const OUT = path.join(ROOT, 'src/content/posts');
const PUBLIC_DIR = path.join(ROOT, 'public');
const PUBLIC_IMAGES = path.join(PUBLIC_DIR, 'images');
const SECTIONS_FILE = path.join(ROOT, 'src/data/sections.json');

const CLEAN = process.argv.includes('--clean');

/** 顶层目录即分类。 */
const CATEGORIES = new Set(['tutorial', 'notes', 'diaries', 'ctf']);
/** 需要跳过的文件（站点配置、首页、友链）。 */
const SKIP_FILES = new Set(['_sidebar.md', '_navbar.md', '_coverpage.md', 'README.md', 'links.md']);
/** 需要跳过的目录（空置的英文版）。 */
const SKIP_DIRS = new Set(['en-us']);

const FENCE = '\x60\x60\x60';
const IMAGE_RE = /!\[([^\]]*)\]\(\s*(?!https?:\/|\/)([^)\s]+?)\s*\)/g;
const LEADING_EMSP_RE = /^(&emsp;)+/gm;
const FRONTMATTER_RE = /^---\n[\s\S]*?\n---\n/;

/* ------------------------------ git 日期 ------------------------------ */

const gitDateCache = new Map();

function gitDates(relPath) {
  if (gitDateCache.has(relPath)) return gitDateCache.get(relPath);
  let dates = [];
  try {
    const out = execFileSync(
      'git',
      ['log', '--follow', '--format=%ad', '--date=short', '--', path.join('docs', relPath)],
      { cwd: ROOT, encoding: 'utf8' },
    );
    dates = out.split('\n').map((s) => s.trim()).filter(Boolean);
  } catch {
    dates = [];
  }
  const result = { first: dates.at(-1) ?? null, last: dates[0] ?? null };
  gitDateCache.set(relPath, result);
  return result;
}

/* ------------------------------ 文本工具 ------------------------------ */

function parseSidebar(text) {
  const map = new Map();
  const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let m;
  while ((m = re.exec(text))) {
    const label = m[1].trim();
    const href = m[2].trim();
    if (!href.startsWith('/')) continue;
    const key = href.replace(/^\/+/, '').replace(/\/+$/, '');
    if (key && !map.has(key)) map.set(key, label);
  }
  return map;
}

function stripMarkdown(line) {
  return line
    .replace(/&(emsp|nbsp);/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\$[^$]*\$/g, '')
    .replace(/\$\$[\s\S]*?\$\$/g, '')
    .replace(/[\x60*_~>#]/g, '')
    .replace(/\s+/g, ' ')
    // 公式被删掉后会在中文之间留下空格，收紧一下
    .replace(/([\u4e00-\u9fff])\s+([\u4e00-\u9fff])/g, '$1$2')
    .replace(/([\u4e00-\u9fff])\s+([\u4e00-\u9fff])/g, '$1$2')
    .replace(/([\u4e00-\u9fff])\s+([\u4e00-\u9fff])/g, '$1$2')
    .replace(/\s+([\uff0c\u3002\uff1b\uff1a\u3001\uff01\uff1f\uff09\u3011\u300d])/g, '$1')
    .replace(/([\uff08\u3010\u300c])\s+/g, '$1')
    .trim();
}

function extractDescription(body) {
  const lines = body.split('\n');
  let inFence = false;
  let inMath = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith(FENCE)) { inFence = !inFence; continue; }
    if (inFence) continue;
    if (line.startsWith('$$')) { inMath = !inMath; continue; }
    if (inMath) continue;
    if (!line) continue;
    if (/^(#{1,6}\s|[-*+]\s|>|\||:::|!\[)/.test(line)) continue;
    const text = stripMarkdown(line);
    if (text.length < 8) continue;
    return text.length > 110 ? text.slice(0, 110).trimEnd() + '…' : text;
  }
  return '';
}

function humanize(slug) {
  return slug
    .split(/[-_]/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

/* ------------------------------ 正文处理 ------------------------------ */

function processBody(body, relDir, report) {
  let out = body.replace(FRONTMATTER_RE, '');

  // 去掉首个 H1（标题已进 frontmatter）
  const lines = out.split('\n');
  const idx = lines.findIndex((l) => l.trim() !== '');
  let title = null;
  if (idx !== -1 && /^#\s+/.test(lines[idx])) {
    title = lines[idx].replace(/^#\s+/, '').trim();
    lines.splice(idx, 1);
    while (lines[idx] !== undefined && lines[idx].trim() === '') lines.splice(idx, 1);
    out = lines.join('\n');
  }

  // 相对路径图片 → /images/xxx
  const copies = [];
  out = out.replace(IMAGE_RE, (full, alt, src) => {
    const abs = path.resolve(SRC, relDir, src);
    if (!abs.startsWith(SRC)) return full;
    const name = path.basename(abs);
    copies.push([abs, path.join(PUBLIC_IMAGES, name)]);
    report.imagesRewritten.push((relDir ? relDir + '/' : '') + src + ' -> /images/' + name);
    return '![' + alt + '](/images/' + name + ')';
  });

  // 段首 &emsp; 缩进
  const before = (out.match(LEADING_EMSP_RE) || []).length;
  out = out.replace(LEADING_EMSP_RE, '');
  report.leadingEmspStripped += before;
  const rest = (out.match(/&emsp;/g) || []).length;
  if (rest > 0) report.remainingEmsp.push((relDir || '.') + ' (' + rest + ')');

  return { title, body: out.replace(/\n{3,}/g, '\n\n').trim() + '\n', copies };
}

/* ------------------------------ 主流程 ------------------------------ */

async function walk(dir, base) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const rel = base ? base + '/' + e.name : e.name;
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      files.push(...(await walk(path.join(dir, e.name), rel)));
    } else if (e.name.endsWith('.md')) {
      files.push(rel);
    }
  }
  return files;
}

async function main() {
  const report = {
    posts: [],
    dropped: [],
    sections: [],
    imagesRewritten: [],
    leadingEmspStripped: 0,
    remainingEmsp: [],
    dateFallbacks: [],
  };

  if (CLEAN) {
    await rm(OUT, { recursive: true, force: true });
    await rm(PUBLIC_IMAGES, { recursive: true, force: true });
  }
  await mkdir(OUT, { recursive: true });
  await mkdir(PUBLIC_IMAGES, { recursive: true });
  await mkdir(path.dirname(SECTIONS_FILE), { recursive: true });

  const sidebarNames = parseSidebar(await readFile(path.join(SRC, '_sidebar.md'), 'utf8'));
  const files = await walk(SRC, '');
  const sectionMeta = new Map();

  for (const rel of files) {
    const base = path.basename(rel);
    const relDir = path.dirname(rel) === '.' ? '' : path.dirname(rel);
    if (SKIP_FILES.has(rel)) continue;

    const raw = await readFile(path.join(SRC, rel), 'utf8');
    const isDirReadme = base === 'README.md';
    const startsWithH1 = raw.trimStart().startsWith('# ');

    // 占位型目录说明：丢弃，文字留作目录描述
    if (isDirReadme && !startsWithH1) {
      const text = stripMarkdown(raw.replace(/^#.*$/gm, '')).trim();
      if (text) sectionMeta.set(relDir, { description: text });
      report.dropped.push(rel);
      continue;
    }

    const { title, body, copies } = processBody(raw, relDir, report);
    const segments = relDir ? relDir.split('/') : [];
    const category = segments[0];
    if (!CATEGORIES.has(category)) {
      report.dropped.push(rel + ' (未知分类)');
      continue;
    }

    const { first, last } = gitDates(rel);
    const date = first ?? last ?? '2024-10-16';
    if (!first) report.dateFallbacks.push(rel);
    const updated = last && last !== date ? last : undefined;

    const tags = segments.slice(1, 2); // 第二层目录作为标签
    const description = extractDescription(body);

    // 目录说明页保留为该目录下的 index 文章
    const outRel = isDirReadme ? relDir + '/index.md' : rel;
    const outPath = path.join(OUT, outRel);
    await mkdir(path.dirname(outPath), { recursive: true });

    const fm = ['---', 'title: ' + JSON.stringify(title ?? humanize(path.basename(rel, '.md'))), 'date: ' + date];
    if (updated) fm.push('updated: ' + updated);
    fm.push('category: ' + category, 'tags: ' + JSON.stringify(tags));
    if (description) fm.push('description: ' + JSON.stringify(description));
    fm.push('---', '');

    await writeFile(outPath, fm.join('\n') + body, 'utf8');
    for (const [from, to] of copies) await copyFile(from, to);

    if (isDirReadme && title) {
      sectionMeta.set(relDir, Object.assign({}, sectionMeta.get(relDir), { title }));
    }
    report.posts.push({ src: rel, out: outRel, title, date, category, tags });
  }

  // 头像
  await copyFile(path.join(SRC, 'Laffey.jpg'), path.join(PUBLIC_DIR, 'avatar.jpg'));

  // 目录元数据
  const dirs = new Set();
  for (const p of report.posts) {
    const dir = path.dirname(p.out);
    if (dir === '.') continue;
    let acc = '';
    for (const s of dir.split('/')) {
      acc = acc ? acc + '/' + s : s;
      dirs.add(acc);
    }
  }
  for (const dir of [...dirs].sort()) {
    const meta = sectionMeta.get(dir) ?? {};
    const name = sidebarNames.get(dir) ?? meta.title ?? humanize(path.basename(dir));
    const entry = { path: dir, name };
    if (meta.description) entry.description = meta.description;
    report.sections.push(entry);
  }
  await writeFile(SECTIONS_FILE, JSON.stringify(report.sections, null, 2) + '\n', 'utf8');

  /* ------------------------------ 报告 ------------------------------ */
  const byCategory = {};
  for (const p of report.posts) byCategory[p.category] = (byCategory[p.category] ?? 0) + 1;
  console.log('文章迁移完成：' + report.posts.length + ' 篇', byCategory);
  console.log('丢弃文件：' + report.dropped.length, report.dropped);
  console.log('目录条目：' + report.sections.length);
  console.log('图片改写：' + report.imagesRewritten.length, report.imagesRewritten);
  console.log('去除段首 &emsp;：' + report.leadingEmspStripped + ' 处');
  if (report.remainingEmsp.length) console.log('仍含行内 &emsp;：', report.remainingEmsp);
  if (report.dateFallbacks.length) console.log('日期回退到默认值：', report.dateFallbacks);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
