// node demos/harbor/pack.cjs  —  create a single, offline playable file.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
function source(file) {
  return fs.readFileSync(path.resolve(__dirname, file), 'utf8');
}
function inlineImage(_, file) {
  const image = fs.readFileSync(path.resolve(__dirname, file));
  const mime = file.endsWith('.png') ? 'png' : 'jpeg';
  return 'url("data:image/' + mime + ';base64,' + image.toString('base64') + '")';
}
const html = source('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) =>
    '<style>\n' + source(file).replace(/url\(['"]?([^)'"]+)['"]?\)/g, inlineImage) + '\n</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_, file) =>
    '<script>\n' + source(file).replace(/<\/script/gi, '<\\/script') + '\n</script>');
const target = path.resolve(__dirname, '../../dist/MathGarden-Harbor-Demo.html');
fs.mkdirSync(path.dirname(target), {recursive:true});
fs.writeFileSync(target, html);
console.log(target, fs.statSync(target).size, 'bytes');
