/* Small, safe Markdown to HTML renderer (all raw HTML is escaped) plus note helpers. Browser: window.MD. Node: require('./md.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MD = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function safeUrl(u) { u = u.trim(); return /^(https?:\/\/|mailto:|#)/i.test(u) ? u : null; }
  function inline(s) {
    var codes = []; s = s.replace(/`([^`]+)`/g, function (_, c) { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
    var lits = []; s = s.replace(/\\([\\`*_{}\[\]()#+\-.!|<>~])/g, function (_, c) { lits.push(c); return '\u0001' + (lits.length - 1) + '\u0001'; });
    s = esc(s);
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (m, alt, u) { var x = safeUrl(u.replace(/&amp;/g, '&')); return x && /^https?:/i.test(x) ? '<img alt="' + alt + '" src="' + esc(x) + '">' : m; });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, t, u) { var x = safeUrl(u.replace(/&amp;/g, '&')); return x ? '<a href="' + esc(x) + '" target="_blank" rel="noopener noreferrer">' + t + '</a>' : t; });
    s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, function (m, pre, u) { return pre + '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + u + '</a>'; });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>').replace(/~~([^~]+)~~/g, '<del>$1</del>');
    s = s.replace(/(^|\s)#([\w\u0600-\u06FF\u0D00-\u0D7F-]+)/g, '$1<span class="tag">#$2</span>');
    s = s.replace(/\u0001(\d+)\u0001/g, function (_, i) { return esc(lits[+i]); });
    return s.replace(/\u0000(\d+)\u0000/g, function (_, i) { return '<code>' + esc(codes[+i]) + '</code>'; });
  }
  function render(src) {
    var lines = String(src).replace(/\r\n?/g, '\n').split('\n'), out = [], i = 0, para = [];
    function flush() { if (para.length) { out.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = []; } }
    while (i < lines.length) {
      var l = lines[i], m;
      if (/^```/.test(l)) { flush(); var code = []; i++; while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]); i++; out.push('<pre><code>' + esc(code.join('\n')) + '</code></pre>'); continue; }
      if ((m = /^(#{1,6})\s+(.*)$/.exec(l))) { flush(); out.push('<h' + m[1].length + '>' + inline(m[2]) + '</h' + m[1].length + '>'); i++; continue; }
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { flush(); out.push('<hr>'); i++; continue; }
      if (/^>\s?/.test(l)) { flush(); var q = []; while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, '')); out.push('<blockquote>' + render(q.join('\n')) + '</blockquote>'); continue; }
      if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {
        flush(); var ordered = /^\s*\d/.test(l), items = [];
        while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) { var t = lines[i++].replace(/^\s*([-*+]|\d+[.)])\s+/, ''), tm = /^\[([ xX])\]\s+(.*)$/.exec(t); items.push(tm ? '<li class="task"><input type="checkbox" disabled' + (tm[1] !== ' ' ? ' checked' : '') + '> ' + inline(tm[2]) + '</li>' : '<li>' + inline(t) + '</li>'); }
        out.push((ordered ? '<ol>' : '<ul>') + items.join('') + (ordered ? '</ol>' : '</ul>')); continue;
      }
      if (/^\|.*\|\s*$/.test(l) && i + 1 < lines.length && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        flush(); var cells = function (r) { return r.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return inline(c.trim()); }); }, head = cells(l), rows = []; i += 2;
        while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
        out.push('<table><thead><tr>' + head.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'); continue;
      }
      if (/^\s*$/.test(l)) { flush(); i++; continue; }
      para.push(l); i++;
    }
    flush(); return out.join('\n');
  }
  function title(text) { var first = String(text).split('\n').filter(function (x) { return x.trim(); })[0] || 'Untitled'; return first.replace(/^#+\s*/, '').replace(/[*_`~]/g, '').trim().slice(0, 80) || 'Untitled'; }
  function tags(text) { var seen = {}, out = []; String(text).replace(/```[\s\S]*?```/g, '').replace(/(^|\s)#([\w\u0600-\u06FF\u0D00-\u0D7F-]+)/g, function (_, p, t) { t = t.toLowerCase(); if (!seen[t] && !/^\d+$/.test(t)) { seen[t] = 1; out.push(t); } }); return out; }
  function filename(text) { return (title(text).toLowerCase().replace(/[^\w\u0600-\u06FF\u0D00-\u0D7F]+/g, '-').replace(/^-+|-+$/g, '') || 'note').slice(0, 60) + '.md'; }
  function search(notes, q, tag) { q = (q || '').toLowerCase().trim(); return notes.filter(function (n) { return (!tag || tags(n.text).indexOf(tag) >= 0) && (!q || n.text.toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) { return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updated - a.updated; }); }
  return { render: render, inline: inline, esc: esc, title: title, tags: tags, filename: filename, search: search };
});
