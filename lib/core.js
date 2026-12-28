'use strict';
/* Front matter, slugs, dates and XML helpers for the blog generator. */
function frontMatter(src) {
  var m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(src); if (!m) return { data: {}, body: src };
  var data = {}; m[1].split(/\r?\n/).forEach(function (line) {
    var kv = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(line); if (!kv) return; var v = kv[2].trim();
    if (/^\[.*\]$/.test(v)) v = v.slice(1, -1).split(',').map(function (x) { return x.trim().replace(/^["']|["']$/g, ''); }).filter(Boolean);
    else if (v === 'true' || v === 'false') v = v === 'true'; else v = v.replace(/^["']|["']$/g, '');
    data[kv[1]] = v;
  });
  return { data: data, body: m[2] };
}
function slugify(s) { return String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\u0600-\u06FF\u0D00-\u0D7F]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'post'; }
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function validDate(d) { return /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d + 'T00:00:00Z')); }
function readingTime(text) { var w = (String(text).match(/\S+/g) || []).length; return Math.max(1, Math.round(w / 200)); }
function excerpt(html, n) { var t = String(html).replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, function (e) { return { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" }[e] || ' '; }).replace(/\s+/g, ' ').trim(); return t.length > (n || 160) ? t.slice(0, (n || 160) - 1).replace(/\s+\S*$/, '') + '…' : t; }
function rfc822(d) { return new Date(d + 'T00:00:00Z').toUTCString(); }
var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function niceDate(d) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d); return m ? MON[+m[2] - 1] + ' ' + (+m[3]) + ', ' + m[1] : String(d); }
function rtl(lang) { return /^(ar|fa|he|ur|ps|ckb|dv|yi)(-|$)/i.test(String(lang || '')); }
module.exports = { niceDate: niceDate, rtl: rtl, frontMatter: frontMatter, slugify: slugify, esc: esc, validDate: validDate, readingTime: readingTime, excerpt: excerpt, rfc822: rfc822 };
