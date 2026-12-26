'use strict';
/* Build the blog: posts/*.md -> out/ (index, posts, tags, feed.xml, sitemap.xml). No dependencies. */
var fs = require('fs'), path = require('path'), C = require('./core'), MD = require('./md');
function layout(site, title, body, rel, desc) {
  return '<!doctype html>\n<html lang="' + C.esc(site.lang || 'en') + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>' + C.esc(title) + '</title><meta name="description" content="' + C.esc(desc || site.description || '') + '">\n<link rel="stylesheet" href="' + rel + 'style.css"><link rel="alternate" type="application/rss+xml" title="' + C.esc(site.title) + '" href="' + rel + 'feed.xml"></head>\n<body><header class="site"><a class="brand" href="' + rel + 'index.html">' + C.esc(site.title) + '</a><nav><a href="' + rel + 'tags/index.html">Tags</a> <a href="' + rel + 'feed.xml">RSS</a></nav></header>\n<main>' + body + '</main>\n<footer class="site">© ' + new Date().getFullYear() + ' ' + C.esc(site.author || '') + ' · Built with <a href="https://github.com/itsmefaijas/static-blog-generator">static-blog-generator</a></footer></body></html>\n';
}
function card(p, rel) { return '<article class="card"><h2><a href="' + rel + 'posts/' + p.slug + '.html">' + C.esc(p.title) + '</a></h2><p class="meta">' + p.date + ' · ' + p.minutes + ' min read' + (p.tags.length ? ' · ' + p.tags.map(function (t) { return '<a href="' + rel + 'tags/' + C.slugify(t) + '.html">#' + C.esc(t) + '</a>'; }).join(' ') : '') + '</p><p>' + C.esc(p.description) + '</p></article>'; }
/** read posts; returns {posts, warnings} */
function load(dir, opts) {
  var warnings = [], posts = [], seen = {};
  fs.readdirSync(dir).filter(function (f) { return /\.md$/i.test(f); }).sort().forEach(function (f) {
    var fm = C.frontMatter(fs.readFileSync(path.join(dir, f), 'utf8')), d = fm.data;
    if (d.draft === true && !opts.drafts) return;
    if (!d.title) { warnings.push(f + ': missing title, skipped'); return; }
    if (!C.validDate(d.date || '')) { warnings.push(f + ': date must be YYYY-MM-DD, skipped'); return; }
    var slug = C.slugify(d.slug || f.replace(/\.md$/i, '').replace(/^\d{4}-\d\d-\d\d-/, '')); if (seen[slug]) { warnings.push(f + ': duplicate slug "' + slug + '", skipped'); return; } seen[slug] = 1;
    var html = MD.render(fm.body), tags = Array.isArray(d.tags) ? d.tags : d.tags ? [d.tags] : [];
    posts.push({ file: f, slug: slug, title: d.title, date: d.date, tags: tags, html: html, description: d.description || C.excerpt(html), minutes: C.readingTime(fm.body) });
  });
  posts.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug < b.slug ? -1 : 1; });
  return { posts: posts, warnings: warnings };
}
function build(root, opts) {
  opts = opts || {}; var site = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf8')), out = path.join(root, opts.out || site.out || 'docs'), base = String(site.url || '').replace(/\/+$/, '');
  var L = load(path.join(root, 'posts'), opts), posts = L.posts, files = {};
  files['index.html'] = layout(site, site.title, '<h1>' + C.esc(site.title) + '</h1><p class="lead">' + C.esc(site.description || '') + '</p>' + (posts.length ? posts.map(function (p) { return card(p, ''); }).join('\n') : '<p>No posts yet.</p>'), '', site.description);
  posts.forEach(function (p, i) {
    var prev = posts[i + 1], next = posts[i - 1];
    files['posts/' + p.slug + '.html'] = layout(site, p.title + ' · ' + site.title, '<article class="post"><h1>' + C.esc(p.title) + '</h1><p class="meta">' + p.date + ' · ' + p.minutes + ' min read' + (p.tags.length ? ' · ' + p.tags.map(function (t) { return '<a href="../tags/' + C.slugify(t) + '.html">#' + C.esc(t) + '</a>'; }).join(' ') : '') + '</p>' + p.html + '</article><nav class="pager">' + (prev ? '<a href="' + prev.slug + '.html">← ' + C.esc(prev.title) + '</a>' : '<span></span>') + (next ? '<a href="' + next.slug + '.html">' + C.esc(next.title) + ' →</a>' : '') + '</nav>', '../', p.description);
  });
  var tags = {}; posts.forEach(function (p) { p.tags.forEach(function (t) { (tags[t] = tags[t] || []).push(p); }); });
  Object.keys(tags).forEach(function (t) { files['tags/' + C.slugify(t) + '.html'] = layout(site, '#' + t + ' · ' + site.title, '<h1>#' + C.esc(t) + '</h1>' + tags[t].map(function (p) { return card(p, '../'); }).join('\n'), '../'); });
  files['tags/index.html'] = layout(site, 'Tags · ' + site.title, '<h1>Tags</h1><ul class="tags">' + Object.keys(tags).sort().map(function (t) { return '<li><a href="' + C.slugify(t) + '.html">#' + C.esc(t) + '</a> (' + tags[t].length + ')</li>'; }).join('') + '</ul>', '../');
  files['feed.xml'] = '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>' + C.esc(site.title) + '</title><link>' + C.esc(base + '/') + '</link><description>' + C.esc(site.description || '') + '</description>\n' + posts.slice(0, 20).map(function (p) { var u = base + '/posts/' + p.slug + '.html'; return '<item><title>' + C.esc(p.title) + '</title><link>' + C.esc(u) + '</link><guid>' + C.esc(u) + '</guid><pubDate>' + C.rfc822(p.date) + '</pubDate><description>' + C.esc(p.description) + '</description></item>'; }).join('\n') + '\n</channel></rss>\n';
  files['sitemap.xml'] = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>' + C.esc(base + '/') + '</loc></url>\n' + posts.map(function (p) { return '<url><loc>' + C.esc(base + '/posts/' + p.slug + '.html') + '</loc><lastmod>' + p.date + '</lastmod></url>'; }).join('\n') + '\n</urlset>\n';
  files['style.css'] = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8'); files['.nojekyll'] = '';
  if (!opts.dryRun) { fs.rmSync(out, { recursive: true, force: true }); Object.keys(files).forEach(function (f) { var p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, files[f]); }); }
  return { files: files, posts: posts, warnings: L.warnings, out: out };
}
module.exports = { build: build, load: load };
