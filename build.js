#!/usr/bin/env node
'use strict';
/* Usage: node build.js [--drafts] [--out docs] */
var B = require('./lib/build'), args = process.argv.slice(2), i = args.indexOf('--out');
var r = B.build(__dirname, { drafts: args.indexOf('--drafts') >= 0, out: i >= 0 ? args[i + 1] : undefined });
r.warnings.forEach(function (w) { console.warn('warning: ' + w); });
console.log('Built ' + r.posts.length + ' post' + (r.posts.length === 1 ? '' : 's') + ' and ' + Object.keys(r.files).length + ' files into ' + require('path').relative(process.cwd(), r.out) + '/');
