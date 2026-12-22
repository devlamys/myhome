import { build } from 'esbuild';
import fs from 'fs';

const r = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  write: false,
});
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const template = fs.readFileSync('template.html', 'utf8');
const i = template.indexOf('/*BUNDLE*/');
const html = template.slice(0, i) + js + template.slice(i + 10);
const lite = html.replace('<html', '<html data-q="low"');

fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', html);
// Keep legacy URLs working.
fs.writeFileSync('dist/walkthrough.html', html);
fs.writeFileSync('dist/walkthrough-lite.html', lite);

const kb = (fs.statSync('dist/index.html').size / 1024) | 0;
console.log(`dist/index.html ${kb} KB`);
console.log('dist/walkthrough.html written');
console.log('dist/walkthrough-lite.html written');
