#!/usr/bin/env node
'use strict';
/* Usage:
   node build.js [--drafts] [--out docs]      build the site
   node build.js --new "Post title" [--tags a,b]   start a new draft post
   node build.js --serve [--port 8080]         build, serve locally and rebuild when files change */
var B = require('./lib/build'), fs = require('fs'), path = require('path'), args = process.argv.slice(2);
function arg(n) { var i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; }
if (args.indexOf('--new') >= 0) {
  try { var f = B.newPost(__dirname, arg('--new'), { tags: (arg('--tags') || '').split(',') }); console.log('Created ' + path.relative(process.cwd(), f) + ' (draft: true). Set draft: false when it is ready.'); } catch (e) { console.error(e.message); process.exit(1); }
  return;
}
var opts = { drafts: args.indexOf('--drafts') >= 0, out: arg('--out') };
function run() {
  var r = B.build(__dirname, opts);
  r.warnings.forEach(function (w) { console.warn('warning: ' + w); });
  if (r.scheduled.length) console.log('Scheduled for later: ' + r.scheduled.join(', '));
  console.log('Built ' + r.posts.length + ' post' + (r.posts.length === 1 ? '' : 's') + ' and ' + Object.keys(r.files).length + ' files into ' + path.relative(process.cwd(), r.out) + '/');
  return r;
}
var r = run();
if (args.indexOf('--serve') >= 0) {
  var port = +(arg('--port') || 8080), types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.xml': 'application/xml', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.txt': 'text/plain' };
  require('http').createServer(function (req, res) {
    var u = decodeURIComponent(req.url.split('?')[0]), p = path.join(r.out, path.normalize(u).replace(/^(\.\.[/\\])+/, ''));
    if (!p.startsWith(r.out)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    fs.readFile(p, function (err, buf) { if (err) { res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(fs.existsSync(path.join(r.out, '404.html')) ? fs.readFileSync(path.join(r.out, '404.html')) : 'Not found'); } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(buf); });
  }).listen(port, '127.0.0.1', function () { console.log('Serving on http://localhost:' + port + '/ (Ctrl+C to stop). Links use the url in site.config.json for feeds only.'); });
  var t = null; ['posts', 'pages', 'static', 'lib'].concat(['site.config.json']).forEach(function (w) { var p = path.join(__dirname, w); if (fs.existsSync(p)) fs.watch(p, { recursive: fs.statSync(p).isDirectory() }, function () { clearTimeout(t); t = setTimeout(function () { try { r = run(); } catch (e) { console.error(e.message); } }, 200); }); });
}
