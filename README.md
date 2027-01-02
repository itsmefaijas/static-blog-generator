# Static Blog Generator

A tiny blog engine in plain Node.js with **zero dependencies**. Write posts as Markdown files with a few lines of front matter, run one command, and get a fast static site with a home page, post pages, tag pages, an RSS feed and a sitemap, ready for GitHub Pages.

**Live demo:** https://itsmefaijas.github.io/static-blog-generator/

## Quick start

```bash
node build.js            # builds posts/*.md into docs/
node build.js --drafts   # include posts marked draft: true
node build.js --out public
node build.js --new "My next post" --tags guide,notes   # start a draft post
node build.js --serve    # preview at http://localhost:8080, rebuilds when you save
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
pinned: false        # true keeps it at the top of the home page
updated: 2026-12-30  # optional, shown on the post and in the sitemap
image: static/cover.png   # optional cover and share picture (https or a file in static/)
toc: true            # table of contents; on by itself when a post has 3+ headings
lang: ar             # optional; Arabic, Persian, Hebrew and Urdu posts read right to left
---
Write **Markdown** here.
```

The date prefix in the file name is dropped from the address (`posts/my-post.html`). Set `slug:` to choose your own.

## Features

- Markdown: headings, bold, italic, strike, code blocks, lists, task lists, quotes, tables, links, images
- Home page with pinned posts, reading time, summaries and pages of `perPage` posts
- Search page that works on GitHub Pages with no server, an archive by year and a tag cloud
- Table of contents and link anchors on headings, related posts by tag, share links and previous/next links
- Pages such as About from `pages/*.md`, linked in the menu with `nav`; files in `static/` are copied as they are (pictures, `CNAME`, favicon)
- Share tags (Open Graph), canonical links and structured data for search engines
- RSS 2.0 (`feed.xml`), JSON Feed (`feed.json`), `sitemap.xml`, `robots.txt` and a 404 page
- Light and dark switch, copy buttons on code, a reading progress bar
- Drafts, posts scheduled for a future date, duplicate-slug and bad-date warnings
- `--new` to start a post and `--serve` for a local preview that rebuilds when you save
- Safe output: raw HTML in posts is escaped, links must be http(s) or mailto
- CI runs the tests and the build on every push

## Configure

`site.config.json`:

```json
{ "title": "My blog", "description": "What it is about", "author": "Your Name", "url": "https://you.github.io/your-repo", "lang": "en", "out": "docs", "perPage": 10, "nav": [{ "title": "About", "url": "about.html" }], "image": "static/share.png" }
```

## License

MIT © Faijas · AutoTechServe
