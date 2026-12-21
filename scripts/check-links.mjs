#!/usr/bin/env node
/**
 * 构建产物自检：扫描 dist/ 里所有 HTML，校验站内链接与页内锚点是否都能解析到。
 *
 *   npm run build && npm run check:links
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
}

const exists = async (target) => {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
};

const files = await walk(DIST);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const problems = [];
let checked = 0;

for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  const rel = path.relative(DIST, file);
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  // 去掉脚本与样式，避免把代码里的字符串当成链接
  const markup = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');

  // 公式应当全部被 KaTeX 渲染：正文里不应再出现裸的 $
  const text = markup
    .replace(/<pre[\s\S]*?<\/pre>/g, '')
    .replace(/<annotation[\s\S]*?<\/annotation>/g, '')
    .replace(/<[^>]+>/g, '');
  const stray = text.match(/\$[^$]{1,80}\$/g);
  if (stray) problems.push(rel + ' -> 疑似未渲染的公式 ' + JSON.stringify(stray.slice(0, 3)));

  for (const match of markup.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const raw = match[1];
    if (/^(https?:|mailto:|tel:|data:|\/\/)/.test(raw)) continue;

    if (raw.startsWith('#')) {
      const id = decodeURIComponent(raw.slice(1));
      if (id && !ids.has(id)) problems.push(rel + ' -> 锚点缺失 ' + raw);
      checked++;
      continue;
    }

    const [pathPart] = raw.split(/[?#]/);
    if (!pathPart) continue;
    const base = pathPart.startsWith('/')
      ? path.join(DIST, pathPart)
      : path.resolve(path.dirname(file), pathPart);
    const candidates = pathPart.endsWith('/')
      ? [path.join(base, 'index.html')]
      : [base, path.join(base, 'index.html'), base + '.html'];

    let ok = false;
    for (const candidate of candidates) {
      if (await exists(candidate)) {
        ok = true;
        break;
      }
    }
    checked++;
    if (!ok) problems.push(rel + ' -> 链接缺失 ' + raw);
  }
}

console.log('检查页面 ' + htmlFiles.length + ' 个，链接 ' + checked + ' 条');
if (problems.length > 0) {
  console.log('发现 ' + problems.length + ' 个问题：');
  for (const problem of problems) console.log('  ' + problem);
  process.exit(1);
}
console.log('全部站内链接与锚点均可解析');
