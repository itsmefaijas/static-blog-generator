'use strict';
/* Build the blog: posts/*.md and pages/*.md -> out/ (home with pages, posts, tags, archive, search, 404, RSS, JSON Feed, sitemap, robots). No dependencies. */
var fs = require('fs'), path = require('path'), C = require('./core'), MD = require('./md');
var RESERVED = { index: 1, archive: 1, search: 1, '404': 1, feed: 1, sitemap: 1, robots: 1 };
function today() { return new Date().toISOString().slice(0, 10); }
function strip(html) { return C.excerpt(html, 100000); }
/** Give h2/h3 an id and an anchor link; returns {html, toc:[{level, id, text}]} */
function headings(html) {
  var seen = {}, toc = [];
  html = html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, function (m, lv, inner) {
    var text = strip(inner), id = C.slugify(text) || 'section', n = id, k = 1; while (seen[n]) n = id + '-' + (k++); seen[n] = 1;
    toc.push({ level: +lv, id: n, text: text });
    return '<h' + lv + ' id="' + n + '">' + inner + ' <a class="anchor" href="#' + n + '" aria-label="Link to this section">#</a></h' + lv + '>';
  });
  return { html: html, toc: toc };
}
function tagLinks(tags, rel) { return tags.map(function (t) { return '<a href="' + rel + 'tags/' + C.slugify(t) + '.html">#' + C.esc(t) + '</a>'; }).join(' '); }
function meta(p, rel) { return '<p class="meta"><time datetime="' + p.date + '">' + C.niceDate(p.date) + '</time>' + (p.updated && p.updated !== p.date ? ' · updated <time datetime="' + p.updated + '">' + C.niceDate(p.updated) + '</time>' : '') + ' · ' + p.minutes + ' min read' + (p.tags.length ? ' · ' + tagLinks(p.tags, rel) : '') + '</p>'; }
function card(p, rel) { return '<article class="card' + (p.pinned ? ' pinned' : '') + '">' + (p.pinned ? '<span class="pin">Pinned</span>' : '') + '<h2><a href="' + rel + 'posts/' + p.slug + '.html">' + C.esc(p.title) + '</a></h2>' + meta(p, rel) + '<p>' + C.esc(p.description) + '</p></article>'; }
function absImg(img, base) { if (!img) return ''; return /^https:\/\//.test(img) ? img : base + '/' + String(img).replace(/^\/+/, ''); }
function layout(site, pg) {
  var rel = pg.rel || '', base = site.base, url = base + '/' + (pg.path || ''), img = absImg(pg.image || site.image, base), title = pg.title, desc = pg.desc || site.description || '';
  var nav = [['Archive', rel + 'archive.html'], ['Tags', rel + 'tags/index.html'], ['Search', rel + 'search.html']].concat((site.nav || []).filter(function (n) { return n && n.title && n.url; }).map(function (n) { return [n.title, /^https?:\/\//.test(n.url) ? n.url : rel + String(n.url).replace(/^\/+/, '')]; }));
  return '<!doctype html>\n<html lang="' + C.esc(pg.lang || site.lang || 'en') + '"' + (C.rtl(pg.lang || site.lang) ? ' dir="rtl"' : '') + ' data-root="' + rel + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>' + C.esc(title) + '</title><meta name="description" content="' + C.esc(desc) + '">\n' +
    (base ? '<link rel="canonical" href="' + C.esc(url) + '"><meta property="og:url" content="' + C.esc(url) + '">' : '') + '<meta property="og:title" content="' + C.esc(pg.ogTitle || title) + '"><meta property="og:description" content="' + C.esc(desc) + '"><meta property="og:type" content="' + (pg.type || 'website') + '"><meta property="og:site_name" content="' + C.esc(site.title) + '">' + (img ? '<meta property="og:image" content="' + C.esc(img) + '"><meta name="twitter:card" content="summary_large_image">' : '<meta name="twitter:card" content="summary">') + '\n' +
    '<meta name="theme-color" content="#0B1F33"><meta name="color-scheme" content="light dark">' + (site.favicon ? '<link rel="icon" href="' + rel + site.favicon + '">' : '') + '<link rel="stylesheet" href="' + rel + 'style.css"><link rel="alternate" type="application/rss+xml" title="' + C.esc(site.title) + '" href="' + rel + 'feed.xml"><link rel="alternate" type="application/feed+json" title="' + C.esc(site.title) + '" href="' + rel + 'feed.json">' + (pg.jsonld ? '\n<script type="application/ld+json">' + JSON.stringify(pg.jsonld).replace(/</g, '\\u003c') + '</script>' : '') + '<script>try{var t=localStorage.getItem("blog-theme");if(t)document.documentElement.setAttribute("data-theme",t)}catch(e){}</script><script src="' + rel + 'site.js" defer></script></head>\n' +
    '<body><a class="skip" href="#main">Skip to content</a><header class="site"><a class="brand" href="' + rel + 'index.html">' + C.esc(site.title) + '</a><nav>' + nav.map(function (n) { return '<a href="' + C.esc(n[1]) + '">' + C.esc(n[0]) + '</a>'; }).join(' ') + ' <a href="' + rel + 'feed.xml">RSS</a> <button type="button" id="theme" aria-label="Switch light or dark">◐</button></nav></header>\n<main id="main">' + pg.body + '</main>\n<footer class="site">© ' + site.year + ' ' + C.esc(site.author || '') + ' · Built with <a href="https://github.com/itsmefaijas/static-blog-generator">static-blog-generator</a></footer></body></html>\n';
}
/** read posts; returns {posts, warnings, scheduled} */
function load(dir, opts) {
  opts = opts || {}; var warnings = [], posts = [], seen = {}, scheduled = [], now = opts.today || today();
  if (!fs.existsSync(dir)) return { posts: posts, warnings: warnings, scheduled: scheduled };
  fs.readdirSync(dir).filter(function (f) { return /\.md$/i.test(f); }).sort().forEach(function (f) {
    var fm = C.frontMatter(fs.readFileSync(path.join(dir, f), 'utf8')), d = fm.data;
    if (d.draft === true && !opts.drafts) return;
    if (!d.title) { warnings.push(f + ': missing title, skipped'); return; }
    if (!C.validDate(d.date || '')) { warnings.push(f + ': date must be YYYY-MM-DD, skipped'); return; }
    if (d.date > now && !opts.drafts) { scheduled.push(f + ' (' + d.date + ')'); return; }
    if (d.updated && !C.validDate(d.updated)) { warnings.push(f + ': updated must be YYYY-MM-DD, ignored'); d.updated = ''; }
    var slug = C.slugify(d.slug || f.replace(/\.md$/i, '').replace(/^\d{4}-\d\d-\d\d-/, '')); if (seen[slug]) { warnings.push(f + ': duplicate slug "' + slug + '", skipped'); return; } seen[slug] = 1;
    var h = headings(MD.render(fm.body)), tags = Array.isArray(d.tags) ? d.tags : d.tags ? [d.tags] : [];
    posts.push({ file: f, slug: slug, title: d.title, date: d.date, updated: d.updated || '', tags: tags, html: h.html, toc: d.toc === true || (d.toc !== false && h.toc.length >= 3) ? h.toc : [], description: d.description || C.excerpt(h.html), minutes: C.readingTime(fm.body), words: (fm.body.match(/\S+/g) || []).length, pinned: d.pinned === true, image: /^(https:\/\/|[\w./-]+$)/.test(d.image || '') ? d.image : '', lang: /^[a-z]{2}(-[A-Za-z]{2})?$/.test(d.lang || '') ? d.lang : '', text: strip(h.html) });
  });
  posts.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug < b.slug ? -1 : 1; });
  return { posts: posts, warnings: warnings, scheduled: scheduled };
}
/** Posts that share the most tags with p, newest first among equals. */
function related(p, posts, n) { return posts.filter(function (q) { return q !== p; }).map(function (q) { return { q: q, s: q.tags.filter(function (t) { return p.tags.indexOf(t) >= 0; }).length }; }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s || (a.q.date < b.q.date ? 1 : -1); }).slice(0, n || 3).map(function (x) { return x.q; }); }
function share(site, p, url) { var t = encodeURIComponent(p.title), u = encodeURIComponent(url); return '<p class="share">Share: <a href="https://x.com/intent/post?text=' + t + '&amp;url=' + u + '" target="_blank" rel="noopener noreferrer">X</a> <a href="https://www.linkedin.com/sharing/share-offsite/?url=' + u + '" target="_blank" rel="noopener noreferrer">LinkedIn</a> <a href="https://wa.me/?text=' + t + '%20' + u + '" target="_blank" rel="noopener noreferrer">WhatsApp</a> <button type="button" class="copylink" data-url="' + C.esc(url) + '">Copy link</button></p>'; }
function copyDir(src, dst, files, prefix) { if (!fs.existsSync(src)) return; fs.readdirSync(src).forEach(function (f) { if (f[0] === '.') return; var s = path.join(src, f), st = fs.statSync(s); if (st.isDirectory()) copyDir(s, dst, files, prefix + f + '/'); else files[prefix + f] = fs.readFileSync(s); }); }
function build(root, opts) {
  opts = opts || {}; var site = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf8')), out = path.join(root, opts.out || site.out || 'docs');
  site.base = String(site.url || '').replace(/\/+$/, ''); site.year = opts.year || new Date().getFullYear(); var per = Math.max(1, Math.min(100, parseInt(site.perPage, 10) || 10)), basePath = site.base ? new URL(site.base + '/').pathname : '/';
  var L = load(path.join(root, 'posts'), opts), posts = L.posts, files = {}, warnings = L.warnings.slice(), sitemap = [['', '']];
  copyDir(path.join(root, 'static'), out, files, ''); if (!site.favicon && files['favicon.svg']) site.favicon = 'favicon.svg';
  var ordered = posts.filter(function (p) { return p.pinned; }).concat(posts.filter(function (p) { return !p.pinned; })), pages = Math.max(1, Math.ceil(ordered.length / per));
  for (var pg = 1; pg <= pages; pg++) {
    var rel = pg === 1 ? '' : '../', list = ordered.slice((pg - 1) * per, pg * per), name = pg === 1 ? 'index.html' : 'page/' + pg + '.html';
    var pager = pages > 1 ? '<nav class="pager">' + (pg > 1 ? '<a href="' + (pg === 2 ? rel + 'index.html' : (pg - 1) + '.html') + '">← Newer posts</a>' : '<span></span>') + '<span class="muted">Page ' + pg + ' of ' + pages + '</span>' + (pg < pages ? '<a href="' + (pg === 1 ? 'page/2.html' : (pg + 1) + '.html') + '">Older posts →</a>' : '<span></span>') + '</nav>' : '';
    files[name] = layout(site, { title: pg === 1 ? site.title : site.title + ' · page ' + pg, path: pg === 1 ? '' : name, rel: rel, desc: site.description, jsonld: pg === 1 ? { '@context': 'https://schema.org', '@type': 'Blog', name: site.title, description: site.description || '', url: site.base + '/', author: site.author ? { '@type': 'Person', name: site.author } : undefined } : null,
      body: (pg === 1 ? '<section class="hero"><h1>' + C.esc(site.title) + '</h1><p class="lead">' + C.esc(site.description || '') + '</p></section>' : '<h1>' + C.esc(site.title) + ' <span class="muted">page ' + pg + '</span></h1>') + (list.length ? list.map(function (p) { return card(p, rel); }).join('\n') : '<p>No posts yet.</p>') + pager });
    if (pg > 1) sitemap.push([name, '']);
  }
  posts.forEach(function (p, i) {
    var prev = posts[i + 1], next = posts[i - 1], url = site.base + '/posts/' + p.slug + '.html', rl = related(p, posts, 3);
    var toc = p.toc.length ? '<details class="toc" open><summary>On this page</summary><ol>' + p.toc.map(function (t) { return '<li class="l' + t.level + '"><a href="#' + t.id + '">' + C.esc(t.text) + '</a></li>'; }).join('') + '</ol></details>' : '';
    files['posts/' + p.slug + '.html'] = layout(site, { title: p.title + ' · ' + site.title, ogTitle: p.title, path: 'posts/' + p.slug + '.html', rel: '../', desc: p.description, image: p.image, type: 'article', lang: p.lang,
      jsonld: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description, datePublished: p.date, dateModified: p.updated || p.date, url: url, image: absImg(p.image || site.image, site.base) || undefined, keywords: p.tags.join(', ') || undefined, wordCount: p.words, author: site.author ? { '@type': 'Person', name: site.author } : undefined },
      body: '<article class="post"><h1>' + C.esc(p.title) + '</h1>' + meta(p, '../') + (p.image ? '<img class="cover" src="' + C.esc(/^https:\/\//.test(p.image) ? p.image : '../' + p.image.replace(/^\/+/, '')) + '" alt="">' : '') + toc + p.html + '</article>' + share(site, p, url) +
        (rl.length ? '<section class="related"><h2>Related posts</h2>' + rl.map(function (q) { return card(q, '../'); }).join('\n') + '</section>' : '') +
        '<nav class="pager">' + (prev ? '<a href="' + prev.slug + '.html">← ' + C.esc(prev.title) + '</a>' : '<span></span>') + (next ? '<a href="' + next.slug + '.html">' + C.esc(next.title) + ' →</a>' : '') + '</nav>' });
    sitemap.push(['posts/' + p.slug + '.html', p.updated || p.date]);
  });
  var tags = {}; posts.forEach(function (p) { p.tags.forEach(function (t) { (tags[t] = tags[t] || []).push(p); }); });
  Object.keys(tags).forEach(function (t) { files['tags/' + C.slugify(t) + '.html'] = layout(site, { title: '#' + t + ' · ' + site.title, path: 'tags/' + C.slugify(t) + '.html', rel: '../', desc: tags[t].length + ' post' + (tags[t].length === 1 ? '' : 's') + ' tagged #' + t + ' on ' + site.title + '.', body: '<h1>#' + C.esc(t) + ' <span class="muted">' + tags[t].length + '</span></h1>' + tags[t].map(function (p) { return card(p, '../'); }).join('\n') }); sitemap.push(['tags/' + C.slugify(t) + '.html', '']); });
  var max = Math.max.apply(null, Object.keys(tags).map(function (t) { return tags[t].length; }).concat(1));
  files['tags/index.html'] = layout(site, { title: 'Tags · ' + site.title, path: 'tags/index.html', rel: '../', body: '<h1>Tags</h1><ul class="tags">' + Object.keys(tags).sort().map(function (t) { return '<li style="--w:' + (1 + tags[t].length / max).toFixed(2) + '"><a href="' + C.slugify(t) + '.html">#' + C.esc(t) + '</a> <span class="muted">' + tags[t].length + '</span></li>'; }).join('') + '</ul>' });
  var years = {}; posts.forEach(function (p) { var y = p.date.slice(0, 4); (years[y] = years[y] || []).push(p); });
  files['archive.html'] = layout(site, { title: 'Archive · ' + site.title, path: 'archive.html', body: '<h1>Archive</h1><p class="muted">' + posts.length + ' post' + (posts.length === 1 ? '' : 's') + ' · ' + posts.reduce(function (a, p) { return a + p.words; }, 0).toLocaleString('en') + ' words</p>' + Object.keys(years).sort().reverse().map(function (y) { return '<h2>' + y + ' <span class="muted">' + years[y].length + '</span></h2><ul class="archive">' + years[y].map(function (p) { return '<li><time datetime="' + p.date + '">' + C.niceDate(p.date).replace(/,? \d{4}$/, '') + '</time> <a href="posts/' + p.slug + '.html">' + C.esc(p.title) + '</a></li>'; }).join('') + '</ul>'; }).join('') });
  files['search.html'] = layout(site, { title: 'Search · ' + site.title, path: 'search.html', body: '<h1>Search</h1><form class="search" role="search" onsubmit="return false"><input id="q" type="search" placeholder="Search posts" aria-label="Search posts" autofocus></form><p id="sres" class="muted" aria-live="polite"></p><div id="results"></div><noscript><p>Search needs JavaScript. Try the <a href="archive.html">archive</a>.</p></noscript>' });
  files['search.json'] = JSON.stringify(posts.map(function (p) { return { t: p.title, u: 'posts/' + p.slug + '.html', d: p.date, g: p.tags, s: p.description, x: p.text.slice(0, 5000) }; })) + '\n';
  var R = new Set();
  fs.existsSync(path.join(root, 'pages')) && fs.readdirSync(path.join(root, 'pages')).filter(function (f) { return /\.md$/i.test(f); }).forEach(function (f) {
    var fm = C.frontMatter(fs.readFileSync(path.join(root, 'pages', f), 'utf8')), d = fm.data, slug = C.slugify(d.slug || f.replace(/\.md$/i, ''));
    if (d.draft === true && !opts.drafts) return; if (!d.title) { warnings.push('pages/' + f + ': missing title, skipped'); return; }
    if (RESERVED[slug] || R.has(slug)) { warnings.push('pages/' + f + ': the name "' + slug + '" is taken, skipped'); return; } R.add(slug);
    var h = headings(MD.render(fm.body)); files[slug + '.html'] = layout(site, { title: d.title + ' · ' + site.title, ogTitle: d.title, path: slug + '.html', desc: d.description || C.excerpt(h.html), body: '<article class="post page"><h1>' + C.esc(d.title) + '</h1>' + h.html + '</article>' }); sitemap.push([slug + '.html', '']);
  });
  files['404.html'] = layout(site, { title: 'Page not found · ' + site.title, rel: basePath, path: '404.html', body: '<section class="hero"><h1>Page not found</h1><p class="lead">That page is not here. It may have moved.</p><p><a class="btn" href="' + basePath + 'index.html">Go to the home page</a> <a class="btn" href="' + basePath + 'search.html">Search the blog</a></p></section>' });
  sitemap.push(['archive.html', ''], ['tags/index.html', '']);
  files['feed.xml'] = '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>' + C.esc(site.title) + '</title><link>' + C.esc(site.base + '/') + '</link><description>' + C.esc(site.description || '') + '</description><language>' + C.esc(site.lang || 'en') + '</language><atom:link href="' + C.esc(site.base + '/feed.xml') + '" rel="self" type="application/rss+xml"/>\n' + posts.slice(0, 20).map(function (p) { var u = site.base + '/posts/' + p.slug + '.html'; return '<item><title>' + C.esc(p.title) + '</title><link>' + C.esc(u) + '</link><guid>' + C.esc(u) + '</guid><pubDate>' + C.rfc822(p.date) + '</pubDate>' + p.tags.map(function (t) { return '<category>' + C.esc(t) + '</category>'; }).join('') + '<description>' + C.esc(p.description) + '</description></item>'; }).join('\n') + '\n</channel></rss>\n';
  files['feed.json'] = JSON.stringify({ version: 'https://jsonfeed.org/version/1.1', title: site.title, home_page_url: site.base + '/', feed_url: site.base + '/feed.json', description: site.description || '', language: site.lang || 'en', authors: site.author ? [{ name: site.author }] : undefined, items: posts.slice(0, 20).map(function (p) { var u = site.base + '/posts/' + p.slug + '.html'; return { id: u, url: u, title: p.title, summary: p.description, content_html: p.html, date_published: p.date + 'T00:00:00Z', date_modified: (p.updated || p.date) + 'T00:00:00Z', tags: p.tags.length ? p.tags : undefined, image: absImg(p.image, site.base) || undefined }; }) }, null, 2) + '\n';
  files['sitemap.xml'] = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + sitemap.map(function (s) { return '<url><loc>' + C.esc(site.base + '/' + s[0]) + '</loc>' + (s[1] ? '<lastmod>' + s[1] + '</lastmod>' : '') + '</url>'; }).join('\n') + '\n</urlset>\n';
  files['robots.txt'] = 'User-agent: *\nAllow: /\n' + (site.base ? 'Sitemap: ' + site.base + '/sitemap.xml\n' : '');
  files['style.css'] = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8'); files['site.js'] = fs.readFileSync(path.join(__dirname, 'site.js'), 'utf8'); files['.nojekyll'] = '';
  if (!opts.dryRun) { fs.rmSync(out, { recursive: true, force: true }); Object.keys(files).forEach(function (f) { var p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, files[f]); }); }
  return { files: files, posts: posts, warnings: warnings, scheduled: L.scheduled, out: out };
}
/** Create posts/YYYY-MM-DD-slug.md with front matter. Returns the file path. Refuses to overwrite. */
function newPost(root, title, o) {
  o = o || {}; title = String(title || '').trim(); if (!title) throw new Error('Give the post a title, for example: node build.js --new "My first post"');
  var date = o.date || today(), f = path.join(root, 'posts', date + '-' + C.slugify(title) + '.md'), tags = (o.tags || []).map(function (t) { return String(t).trim(); }).filter(Boolean);
  if (fs.existsSync(f)) throw new Error(path.relative(root, f) + ' already exists');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, '---\ntitle: ' + (/[:#]/.test(title) ? JSON.stringify(title) : title) + '\ndate: ' + date + '\ntags: [' + tags.join(', ') + ']\ndescription: \ndraft: true\n---\nWrite your post here.\n');
  return f;
}
module.exports = { build: build, load: load, headings: headings, related: related, newPost: newPost };
