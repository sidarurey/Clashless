import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseTerm } from './schema.ts';

// G-139: yayına giden her veri dosyası şemadan geçer; bozuk veri PR'da yakalanır.
const dir = 'public/data';
const read = (f: string): unknown => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'));
const termFiles = readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'terms.json');

describe('public/data', () => {
  it('en az bir dönem dosyası var', () => {
    expect(termFiles.length).toBeGreaterThan(0);
  });

  it.each(termFiles)('%s parseTerm şemasından geçer', (f) => {
    const term = parseTerm(read(f));
    expect(`${term.id}.json`).toBe(f);
  });

  it('terms.json her dönemi doğru dosyaya bağlar', () => {
    const terms = read('terms.json') as { id: string; label: string; updatedAt: string }[];
    expect(Array.isArray(terms)).toBe(true);
    const ids = terms.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of terms) {
      expect(t.label, t.id).toBeTruthy();
      expect(t.updatedAt, t.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(termFiles, t.id).toContain(`${t.id}.json`);
      expect(parseTerm(read(`${t.id}.json`)).updatedAt, t.id).toBe(t.updatedAt);
    }
  });
});
