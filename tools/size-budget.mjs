// G-174: ana paket (index-*.js) gzip boyutu 110 KB'ı aşarsa hata verir. Kullanım: npm run build && npm run size
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const LIMIT = 110 * 1024;
const dir = 'dist/assets';
const main = readdirSync(dir).filter((f) => /^index-.*\.js$/.test(f));
if (main.length === 0) {
  console.error('dist/assets/index-*.js yok; önce npm run build');
  process.exit(1);
}
let fail = false;
for (const f of main) {
  const size = gzipSync(readFileSync(`${dir}/${f}`)).length;
  const kb = (size / 1024).toFixed(1);
  if (size > LIMIT) {
    console.error(`✗ ${f}: ${kb} KB gzip > 110 KB bütçe`);
    fail = true;
  } else console.log(`✓ ${f}: ${kb} KB gzip (bütçe 110 KB)`);
}
process.exit(fail ? 1 : 0);
