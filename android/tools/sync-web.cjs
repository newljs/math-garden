#!/usr/bin/env node
/*
 * Sync the browser edition (index.html, src/, assets/) into the Android app's
 * assets/www and inject the tablet adaptation layer.
 *
 * Run from anywhere:  node android/tools/sync-web.cjs
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const android = path.join(root, 'android');
const dest = path.join(android, 'app', 'src', 'main', 'assets', 'www');
const padWeb = path.join(android, 'pad-web');

function fail(message) {
  console.error('sync-web: ' + message);
  process.exit(1);
}

function replaceOnce(text, from, to, label) {
  const parts = text.split(from);
  if (parts.length !== 2) fail(label + ': expected exactly one match, found ' + (parts.length - 1));
  return parts[0] + to + parts[1];
}

for (const required of ['index.html', 'src', 'assets']) {
  if (!fs.existsSync(path.join(root, required))) fail('missing web source: ' + required);
}
for (const required of ['pad.css', 'pad.js']) {
  if (!fs.existsSync(path.join(padWeb, required))) fail('missing pad layer file: ' + required);
}

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });

// 1. index.html: tablet viewport, pad-app class, last-loaded pad.css, pad.js after game.js.
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
// 跳过源目录里不存在的本地样式和脚本（例如尚未实现的 6.0 草稿模块），避免安卓页出现 404。
const skipped = [];
html = html.replace(
  /^[ \t]*<(?:link\b[^>]*\bhref="([^"]+)"[^>]*\/?>|script\b[^>]*\bsrc="([^"]+)"><\/script>)[ \t]*\r?\n/gm,
  (line, css, js) => {
    const file = css || js;
    if (!/^(src|assets)\//.test(file) || fs.existsSync(path.join(root, file))) return line;
    skipped.push(file);
    return '';
  }
);
html = replaceOnce(
  html,
  '<!doctype html>',
  '<!doctype html>\n<!-- Generated for Android by android/tools/sync-web.cjs. Edit the web edition at the project root. -->',
  'doctype'
);
html = replaceOnce(
  html,
  '<html lang="zh-CN">',
  '<html lang="zh-CN" class="pad-app">',
  'html class'
);
html = replaceOnce(
  html,
  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">',
  'viewport meta'
);
html = replaceOnce(
  html,
  '</head>',
  '  <link rel="stylesheet" href="src/pad.css">\n</head>',
  'pad.css injection'
);
html = replaceOnce(
  html,
  '</body>',
  '<script src="src/pad.js"></script>\n</body>',
  'pad.js injection'
);
fs.writeFileSync(path.join(dest, 'index.html'), html, 'utf8');

// 2. src/: untouched copies plus the pad layer and one Android-specific wording fix.
fs.cpSync(path.join(root, 'src'), path.join(dest, 'src'), { recursive: true });
fs.copyFileSync(path.join(padWeb, 'pad.css'), path.join(dest, 'src', 'pad.css'));
fs.copyFileSync(path.join(padWeb, 'pad.js'), path.join(dest, 'src', 'pad.js'));

const journalPath = path.join(dest, 'src', 'journal.js');
let journal = fs.readFileSync(journalPath, 'utf8');
journal = replaceOnce(
  journal,
  '数据仅保存在本浏览器',
  '数据仅保存在本设备',
  'journal wording'
);
fs.writeFileSync(journalPath, journal, 'utf8');

// 3. assets/: game art (island.png, meadow.png, grass.svg).
fs.cpSync(path.join(root, 'assets'), path.join(dest, 'assets'), { recursive: true });

// 4. Report.
let files = 0;
let bytes = 0;
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else {
      files += 1;
      bytes += fs.statSync(full).size;
    }
  }
})(dest);

console.log(
  'sync-web: ' + files + ' files, ' + (bytes / 1048576).toFixed(2) + ' MiB -> ' +
  path.relative(root, dest).replace(/\\/g, '/')
);
if (skipped.length) console.log('sync-web: skipped ' + skipped.length + ' missing refs: ' + skipped.join(', '));
