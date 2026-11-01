import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

const bundled = await build({
  entryPoints: ['scripts/standalone-entry.mjs'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  globalName: 'EngineWorks',
  minify: true,
  write: false,
});
const bundle = bundled.outputFiles[0].text;
if (/<\/script/i.test(bundle)) throw new Error('The engine bundle would break the HTML script tag.');
const style = await readFile('public/style.css', 'utf8');
if (/<\/style/i.test(style)) throw new Error('The stylesheet would break the HTML style tag.');
const shell = await readFile('scripts/standalone/shell.html', 'utf8');
const app = await readFile('scripts/standalone/app.js', 'utf8');
const html = shell
  .replace('__STYLE__', () => style)
  .replace('__ENGINE_BUNDLE__', () => bundle)
  .replace('__APP__', () => app);
await writeFile('engine-works.html', html);
console.log('Built engine-works.html: the whole game in one offline file.');
