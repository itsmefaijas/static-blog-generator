# Static Blog Generator

A tiny blog engine in plain Node.js with **zero dependencies**. Write posts as Markdown files with a few lines of front matter, run one command, and get a fast static site with a home page, post pages, tag pages, an RSS feed and a sitemap, ready for GitHub Pages.

**Live demo:** https://itsmefaijas.github.io/static-blog-generator/

## Quick start

```bash
node build.js            # builds posts/*.md into docs/
node build.js --drafts   # include posts marked draft: true
node build.js --out public
```

Then in Settings → Pages choose "Deploy from a branch", `main`, folder `/docs`.

## Writing a post

Create `posts/2026-12-22-my-post.md`:

```markdown
---
title: My post
date: 2026-12-22
tags: [guide, markdown]
description: Optional summary for the home page and RSS.
draft: false
---
Write **Markdown** here.
```

The date prefix in the file name is dropped from the address (`posts/my-post.html`). Set `slug:` to choose your own.

## Features

- Markdown: headings, bold, italic, strike, code blocks, lists, task lists, quotes, tables, links, images
- Home page with reading time and summaries, previous/next links, tag pages and a tag index
- RSS 2.0 feed (`feed.xml`) and `sitemap.xml` using the `url` in `site.config.json`
- Drafts, duplicate-slug and bad-date warnings
- Safe output: raw HTML in posts is escaped, links must be http(s) or mailto
- Light and dark styles in one small CSS file
- CI runs the tests and the build on every push

## Configure

`site.config.json`:

```json
{ "title": "My blog", "description": "What it is about", "author": "Your Name", "url": "https://you.github.io/your-repo", "lang": "en", "out": "docs" }
```

## License

MIT © Faijas Thacharakkal
