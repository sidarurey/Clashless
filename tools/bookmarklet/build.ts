import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';

const out = await build({
  entryPoints: ['tools/bookmarklet/entry.ts'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  write: false,
});
const code = out.outputFiles[0]!.text.trim();
mkdirSync('dist-tools', { recursive: true });
writeFileSync('dist-tools/bookmarklet.txt', 'javascript:' + encodeURIComponent(code) + '\n');
console.log(`✓ dist-tools/bookmarklet.txt (${code.length} bayt)`);
