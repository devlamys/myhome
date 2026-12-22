import { build } from 'esbuild'; import fs from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = fs.readFileSync('template.html', 'utf8');
const i = html.indexOf('/*BUNDLE*/');
fs.writeFileSync('walkthrough.html', html.slice(0, i) + js + html.slice(i + 10));
console.log('walkthrough.html', (fs.statSync('walkthrough.html').size / 1024) | 0, 'KB');

fs.writeFileSync('walkthrough-lite.html', fs.readFileSync('walkthrough.html','utf8').replace('<html', '<html data-q="low"'));
console.log('walkthrough-lite.html written');
