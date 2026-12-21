# Laffey's Blog

基于 [Astro](https://astro.build) 的个人博客，部署在 GitHub Pages（laffey.top）。

## 常用命令

```bash
npm install          # 安装依赖
npm run dev          # 本地开发，默认 http://localhost:4321
npm run build        # 构建到 dist/
npm run preview      # 预览构建产物
npm run check:links  # 校验 dist 里的站内链接、锚点与公式渲染
```

## 目录结构

```
src/
  content/posts/     # 全部文章（Markdown），目录结构即 URL
  data/sections.json # 目录显示名与描述（迁移时生成，可手工改）
  layouts/           # 页面骨架
  components/        # 顶栏、搜索、目录、评论、文章/栏目视图
  lib/               # 站点常量、分类标签名、文章与目录树工具
  pages/             # 首页、归档、标签、友链、RSS、搜索索引
  styles/global.css  # 全站样式（CSS 变量控制深浅色主题）
scripts/
  migrate.mjs        # 一次性迁移脚本（docsify → Astro）
  check-links.mjs    # 构建产物自检
public/              # 静态资源（头像、图片、CNAME、favicon）
```

## 写新文章

在 `src/content/posts/<分类>/<子目录>/` 下新建 `.md` 文件，URL 就是它的路径：

```markdown
---
title: "文章标题"
date: 2026-03-29
category: tutorial        # tutorial | notes | diaries | ctf
tags: ["codeforces"]      # 可选，通常是第二层目录名
description: "一句话摘要"  # 可选，缺省时首页与搜索不显示摘要
---

正文，支持 KaTeX 公式（`$...` 与 `$$...$$`）与代码高亮。
```

导航完全由目录结构自动生成：新增目录或文章后，栏目页、面包屑、上下篇都会自动更新，
不需要再手工维护侧边栏。目录的显示名来自 `src/data/sections.json`，
没有记录时回退为目录名。

## 图片

文章里的外链图片已全部下载到 `public/images/`，Markdown 中用 `/images/xxx` 引用。
新增外链图片后运行 `npm run images` 即可下载并改写（加 `--check` 只报告不改动）。
脚本会校验图片能否完整解码，失败时保留原链接并在报告里列出。

## 部署

推送 `main` 分支后，GitHub Actions 自动构建并发布到 GitHub Pages。
首次使用前需要在仓库 **Settings → Pages → Build and deployment** 里把
**Source** 选成 **GitHub Actions**。域名由 `public/CNAME` 声明。

## 评论

评论区使用 giscus，配置集中在 `src/lib/site.ts` 的 `SITE.giscus`。
默认按 `pathname` 关联讨论；若要接回旧站按标题建立的讨论，把 `mapping` 改成 `'title'`。

## 内容来源

文章由 `docs/`（旧版 docsify 站点）经 `npm run migrate` 迁移而来：
标题取自正文首个 H1，日期取自 git 首次提交，分类与标签取自目录层级。
旧目录 `docs/` 已从仓库删除，需要时可以从 git 历史恢复（例如 `git checkout ec1aa6c -- docs`），
迁移脚本也要在恢复 `docs/` 之后才能重新运行。
