// Uçtan uca testler için test verisini derlenmiş sitenin içine gerçek dosya olarak koyar (dist/data).
// Böylece service worker gerçek ağ/önbellek davranışıyla sınanır; sahte yönlendirme gerekmez.
import { mkdirSync, writeFileSync } from 'node:fs';
import { TERM } from './fixtures.ts';

mkdirSync('dist/data', { recursive: true });
writeFileSync(
  'dist/data/terms.json',
  JSON.stringify([{ id: TERM.id, label: TERM.label, updatedAt: TERM.updatedAt }]),
);
writeFileSync(`dist/data/${TERM.id}.json`, JSON.stringify(TERM));
console.log('e2e verisi: dist/data');
