/* Small helpers for the generated blog: light/dark switch, copy buttons on code, copy link, reading bar and search. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, KEY = 'blog-theme';
  try { var t = localStorage.getItem(KEY); if (t) root.setAttribute('data-theme', t); } catch (e) {}
  function ready(f) { if (d.readyState !== 'loading') f(); else d.addEventListener('DOMContentLoaded', f); }
  function copy(text, b, label) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = label; }, 1500); }, function () { b.textContent = 'Press Ctrl+C'; }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  ready(function () {
    var tb = d.getElementById('theme');
    if (tb) tb.onclick = function () { var dark = root.getAttribute('data-theme') ? root.getAttribute('data-theme') === 'dark' : window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches, n = dark ? 'light' : 'dark'; root.setAttribute('data-theme', n); try { localStorage.setItem(KEY, n); } catch (e) {} };
    Array.prototype.forEach.call(d.querySelectorAll('.post pre'), function (pre) { var b = d.createElement('button'); b.type = 'button'; b.className = 'copy'; b.textContent = 'Copy'; b.onclick = function () { copy(pre.querySelector('code') ? pre.querySelector('code').textContent : pre.textContent, b, 'Copy'); }; pre.appendChild(b); });
    Array.prototype.forEach.call(d.querySelectorAll('.copylink'), function (b) { b.onclick = function () { copy(b.getAttribute('data-url') || location.href, b, 'Copy link'); }; });
    var post = d.querySelector('article.post:not(.page)');
    if (post) { var bar = d.createElement('div'); bar.className = 'progress'; d.body.appendChild(bar); var upd = function () { var r = post.getBoundingClientRect(), h = r.height - innerHeight; bar.style.width = (h > 0 ? Math.min(100, Math.max(0, -r.top / h * 100)) : 100) + '%'; }; addEventListener('scroll', upd, { passive: true }); upd(); }
    var q = d.getElementById('q'); if (!q) return;
    var rel = root.getAttribute('data-root') || '', box = d.getElementById('results'), info = d.getElementById('sres'), data = null;
    function run() {
      var words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      try { history.replaceState(null, '', words.length ? '?q=' + encodeURIComponent(q.value) : location.pathname); } catch (e) {}
      if (!words.length) { box.textContent = ''; info.textContent = data.length + ' posts. Type to search titles, tags and text.'; return; }
      var hits = data.map(function (p) { var t = p.t.toLowerCase(), g = p.g.join(' ').toLowerCase(), x = (p.s + ' ' + p.x).toLowerCase(), s = 0; for (var i = 0; i < words.length; i++) { var w = words[i], k = (t.indexOf(w) >= 0 ? 5 : 0) + (g.indexOf(w) >= 0 ? 3 : 0) + (x.indexOf(w) >= 0 ? 1 : 0); if (!k) return null; s += k; } return { p: p, s: s }; }).filter(Boolean).sort(function (a, b) { return b.s - a.s || (a.p.d < b.p.d ? 1 : -1); });
      info.textContent = hits.length ? hits.length + ' result' + (hits.length === 1 ? '' : 's') : 'Nothing found. Try fewer or other words.';
      box.innerHTML = hits.slice(0, 30).map(function (h) { var p = h.p, x = p.x.toLowerCase(), i = x.indexOf(words[0]), snip = i >= 0 ? (i > 60 ? '…' : '') + p.x.slice(Math.max(0, i - 60), i + 120) + '…' : p.s; return '<article class="card"><h2><a href="' + rel + esc(p.u) + '">' + esc(p.t) + '</a></h2><p class="meta">' + esc(p.d) + (p.g.length ? ' · ' + p.g.map(function (g) { return '#' + esc(g); }).join(' ') : '') + '</p><p>' + esc(snip) + '</p></article>'; }).join('');
    }
    fetch(rel + 'search.json').then(function (r) { return r.json(); }).then(function (j) { data = j; var m = /[?&]q=([^&]*)/.exec(location.search); if (m) q.value = decodeURIComponent(m[1].replace(/\+/g, ' ')); q.oninput = run; run(); }).catch(function () { info.textContent = 'Search could not load. Open the site from a web server, not from a file.'; });
  });
})();
