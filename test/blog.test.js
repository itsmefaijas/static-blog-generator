const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path');
const C = require('../lib/core'), B = require('../lib/build');
test('front matter and helpers', () => {
  const fm = C.frontMatter('---\ntitle: "Hi: there"\ndate: 2026-12-20\ntags: [a, "b c"]\ndraft: true\n---\nBody');
  assert.deepEqual(fm.data, { title: 'Hi: there', date: '2026-12-20', tags: ['a', 'b c'], draft: true }); assert.equal(fm.body, 'Body');
  assert.equal(C.slugify('Héllo, World!'), 'hello-world'); assert.equal(C.slugify('مرحبا بالعالم'), 'مرحبا-بالعالم');
  assert.ok(C.validDate('2026-02-28')); assert.ok(!C.validDate('2026-13-01')); assert.equal(C.readingTime('word '.repeat(401)), 2);
  assert.equal(C.excerpt('<p>a &amp; b</p>'), 'a & b'); assert.equal(C.rfc822('2026-12-20'), 'Sun, 20 Dec 2026 00:00:00 GMT');
});
test('builds the sample site', () => {
  const r = B.build(path.join(__dirname, '..'), { dryRun: true });
  assert.equal(r.posts.length, 2, 'draft skipped'); assert.deepEqual(r.warnings, []);
  assert.equal(r.posts[0].slug, 'writing-a-post');
  ['index.html', 'posts/hello-world.html', 'posts/writing-a-post.html', 'tags/guide.html', 'tags/index.html', 'feed.xml', 'sitemap.xml', 'style.css'].forEach(f => assert.ok(r.files[f], f));
  assert.match(r.files['feed.xml'], /<link>https:\/\/itsmefaijas.github.io\/static-blog-generator\/posts\/writing-a-post.html<\/link>/);
  assert.match(r.files['posts/hello-world.html'], /<h2>Why static\?<\/h2>/); assert.match(r.files['posts/hello-world.html'], /writing-a-post.html">How to write a post →/);
  assert.equal(B.build(path.join(__dirname, '..'), { dryRun: true, drafts: true }).posts.length, 3);
});
test('warnings and safety on a temp site', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-')); fs.mkdirSync(path.join(dir, 'posts'));
  fs.writeFileSync(path.join(dir, 'site.config.json'), JSON.stringify({ title: 'T<x>', url: 'https://e.com/' }));
  fs.writeFileSync(path.join(dir, 'posts', 'a.md'), '---\ntitle: <script>x</script>\ndate: 2026-01-01\n---\n<img src=x onerror=alert(1)>');
  fs.writeFileSync(path.join(dir, 'posts', 'b.md'), '---\ntitle: No date\n---\nx');
  fs.writeFileSync(path.join(dir, 'posts', 'c.md'), '---\ntitle: Dup\ndate: 2026-01-02\nslug: a\n---\nx');
  const r = B.build(dir, {}); assert.equal(r.posts.length, 1); assert.equal(r.warnings.length, 2);
  const html = fs.readFileSync(path.join(dir, 'docs', 'posts', 'a.html'), 'utf8'); assert.ok(!/<script>x|<img src=x/.test(html)); assert.match(html, /T&lt;x&gt;/);
  assert.ok(fs.existsSync(path.join(dir, 'docs', '.nojekyll')));
});
