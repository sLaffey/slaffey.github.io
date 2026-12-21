#!/usr/bin/env node
/**
 * 把文章里的外链图片下载到 public/images/，并把 Markdown 改写为站内路径。
 *
 *   node scripts/localize-images.mjs           # 下载并改写（可重复执行）
 *   node scripts/localize-images.mjs --check   # 只报告，不下载、不改写
 *
 * 已经本地化且能完整解码的图片会被跳过；下载失败的图片保留原链接并在报告里列出。
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const POSTS = path.join(ROOT, 'src/content/posts');
const OUT = path.join(ROOT, 'public/images');
const CHECK_ONLY = process.argv.includes('--check');

const USER_AGENTS = [
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
  'Mozilla/5.0',
];
const IMG_RE = /!\[([^\]]*)\]\(\s*(https?:\/\/[^)\s]+)\s*\)/g;

const MAGICS = [
  { kind: 'png', bytes: [0x89, 0x50, 0x4e, 0x47] },
  { kind: 'jpg', bytes: [0xff, 0xd8, 0xff] },
  { kind: 'gif', bytes: [0x47, 0x49, 0x46] },
  { kind: 'webp', bytes: [0x52, 0x49, 0x46, 0x46] },
  { kind: 'bmp', bytes: [0x42, 0x4d] },
];

function detectKind(buffer) {
  for (const { kind, bytes } of MAGICS) {
    if (bytes.every((b, i) => buffer[i] === b)) return kind;
  }
  const head = buffer.subarray(0, 200).toString('utf8').trimStart();
  if (head.startsWith('<svg') || head.startsWith('<?xml')) return 'svg';
  return null;
}

/** 完整解码一遍，确认文件没有损坏或被截断（优先用 ImageMagick）。 */
function decodes(file) {
  for (const command of ['magick', 'convert']) {
    try {
      execFileSync(command, [file, 'null:'], { stdio: 'pipe' });
      return true;
    } catch (error) {
      if (error.code === 'ENOENT') continue;
      return false;
    }
  }
  return true; // 没有解码器时退回到魔数检查
}

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (entry.name.endsWith('.md')) files.push(full);
  }
  return files;
}

function baseName(url) {
  const pathname = new URL(url).pathname;
  const raw = decodeURIComponent(path.basename(pathname)) || 'image';
  return raw.replace(/[^A-Za-z0-9._-]/g, '-');
}

async function download(url, dest) {
  let lastError = '下载失败';
  for (const agent of USER_AGENTS) {
    const tmp = dest + '.part';
    try {
      execFileSync(
        'curl',
        [
          '-sSL',
          '--fail',
          '--retry',
          '4',
          '--retry-delay',
          '2',
          '--retry-all-errors',
          '-A',
          agent,
          '-m',
          '120',
          '-o',
          tmp,
          url,
        ],
        { stdio: 'pipe' },
      );
      const buffer = await readFile(tmp);
      if (!detectKind(buffer)) throw new Error('返回内容不是图片');
      if (!decodes(tmp)) throw new Error('图片无法完整解码');
      await rm(dest, { force: true });
      await writeFile(dest, buffer);
      await rm(tmp, { force: true });
      return buffer;
    } catch (error) {
      lastError = (error.stderr ? String(error.stderr).trim().split('\n').pop() : error.message) || lastError;
      await rm(tmp, { force: true });
    }
  }
  throw new Error(lastError);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const files = await walk(POSTS);

  /** url -> 本地文件名 */
  const plan = new Map();
  /** 本地文件名 -> url，避免不同 URL 撞名 */
  const taken = new Map();
  const failures = [];
  const stats = { downloaded: 0, reused: 0 };

  // 第一遍：收集 URL 并规划文件名
  const contents = new Map();
  for (const file of files) {
    const text = await readFile(file, 'utf8');
    contents.set(file, text);
    for (const match of text.matchAll(IMG_RE)) {
      const url = match[2];
      if (plan.has(url)) continue;

      let name = baseName(url);
      const owner = taken.get(name);
      if (owner && owner !== url) {
        const hash = createHash('sha1').update(url).digest('hex').slice(0, 8);
        const ext = path.extname(name);
        name = (ext ? name.slice(0, -ext.length) : name) + '-' + hash + ext;
      }
      taken.set(name, url);
      plan.set(url, name);
    }
  }

  // 第二遍：下载（已存在且可解码的文件直接复用）
  for (const [url, name] of [...plan]) {
    const dest = path.join(OUT, name);

    let existing = null;
    try {
      existing = await readFile(dest);
    } catch {
      existing = null;
    }
    if (existing && detectKind(existing) && decodes(dest)) {
      stats.reused++;
      continue;
    }

    if (CHECK_ONLY) {
      failures.push(url + ' (尚未本地化)');
      continue;
    }

    try {
      const buffer = await download(url, dest);
      const kind = detectKind(buffer);
      const ext = path.extname(name).toLowerCase();
      const matches = ext === '.' + kind || (kind === 'jpg' && ext === '.jpeg');
      if (!matches) {
        // 扩展名与实际格式不符时以实际格式为准
        const finalName = name.replace(/\.[^.]*$/, '') + '.' + kind;
        await writeFile(path.join(OUT, finalName), buffer);
        await rm(dest, { force: true });
        plan.set(url, finalName);
        taken.set(finalName, url);
      }
      stats.downloaded++;
    } catch (error) {
      failures.push(url + ' (' + error.message + ')');
      plan.delete(url);
    }
  }

  // 第三遍：改写 Markdown
  let rewritten = 0;
  if (!CHECK_ONLY) {
    for (const [file, text] of contents) {
      const next = text.replace(IMG_RE, (full, alt, url) => {
        const name = plan.get(url);
        if (!name) return full;
        rewritten++;
        return '![' + alt + '](/images/' + name + ')';
      });
      if (next !== text) await writeFile(file, next, 'utf8');
    }
  }

  let total = 0;
  for (const name of plan.values()) {
    try {
      total += (await stat(path.join(OUT, name))).size;
    } catch {
      /* 失败项已从 plan 里去掉 */
    }
  }

  console.log('外链图片 ' + plan.size + ' 张：本次下载 ' + stats.downloaded + '，已存在 ' + stats.reused);
  console.log('改写引用 ' + rewritten + ' 处，本地图片合计 ' + (total / 1024 / 1024).toFixed(2) + ' MB');
  if (failures.length > 0) {
    console.log('未本地化 ' + failures.length + ' 张（保留原链接）：');
    for (const failure of failures) console.log('  ' + failure);
    process.exitCode = 1;
  } else {
    console.log('全部外链图片已本地化');
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
