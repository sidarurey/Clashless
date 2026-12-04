/**
 * ECTS ön koşul ifadeleri: "( MATH 217 veya MATH 259 ) ve MATH 240", "MATH 101 or consent of instructor".
 * "ve", "veya"dan önce bağlar. Ders kodu olmayan ifadeler ("en az 120 AKTS", "hoca izni") `other` düğümü olur:
 * doğrulanamaz; "ve" içinde yok sayılır (yanlış uyarı vermemek için), "veya" içinde seçenek olarak gösterilir.
 */
import type { PrereqExpr } from '../data/schema.ts';
export type { PrereqExpr };

type Token = { t: 'phrase'; v: string } | { t: 'and' } | { t: 'or' } | { t: '(' } | { t: ')' };

/** Büyük harf kodlar, kelime sınırıyla: "AZ 120" gibi küçük harfli düz metinden kod çıkmaz. */
const CODE = /(?<![\p{L}\d])[A-ZÇĞİÖŞÜ]{2,5}(?:\/[A-Z])? \d{3}[A-Z]?(?![\p{L}\d])/gu;
const OPERATOR = /(\(|\)|(?<![\p{L}])(?:veya|ve|or|and)(?![\p{L}]))/giu;

function tokenize(text: string): Token[] {
  const out: Token[] = [];
  for (const part of text.split(OPERATOR)) {
    if (part === undefined) continue;
    const low = part.toLocaleLowerCase('tr');
    if (part === '(' || part === ')') out.push({ t: part });
    else if (low === 've' || low === 'and') out.push({ t: 'and' });
    else if (low === 'veya' || low === 'or') out.push({ t: 'or' });
    else if (part.trim().replace(/[.,;:]+$/g, ''))
      out.push({ t: 'phrase', v: part.trim().replace(/[.,;:]+$/g, '') });
  }
  return out;
}

function phraseNode(v: string): PrereqExpr {
  const codes = v.match(CODE) ?? [];
  if (codes.length === 0) return { type: 'other', text: v };
  if (codes.length === 1 && codes[0] === v) return { type: 'course', code: v };
  // Kod + açıklama karışık: kodları zorunlu say, açıklamayı ayrı tut.
  const rest = v.replace(CODE, ' ').replace(/\s+/g, ' ').trim();
  const items: PrereqExpr[] = codes.map((code) => ({ type: 'course', code }));
  if (rest) items.push({ type: 'other', text: rest });
  return items.length === 1 ? items[0]! : { type: 'and', items };
}

export function parsePrereq(text: string | undefined): PrereqExpr | null {
  const tokens = tokenize(text ?? '');
  let i = 0;
  const flat = (type: 'and' | 'or', items: PrereqExpr[]): PrereqExpr | null =>
    items.length === 0 ? null : items.length === 1 ? items[0]! : { type, items };
  const parseOr = (): PrereqExpr | null => {
    const items: PrereqExpr[] = [];
    for (;;) {
      const x = parseAnd();
      if (x) items.push(x);
      if (tokens[i]?.t !== 'or') break;
      i++;
    }
    return flat('or', items);
  };
  const parseAnd = (): PrereqExpr | null => {
    const items: PrereqExpr[] = [];
    for (;;) {
      const x = parseAtom();
      if (x) items.push(x);
      if (tokens[i]?.t !== 'and') break;
      i++;
    }
    return flat('and', items);
  };
  const parseAtom = (): PrereqExpr | null => {
    const tok = tokens[i];
    if (!tok) return null;
    if (tok.t === 'phrase') {
      i++;
      return phraseNode(tok.v);
    }
    if (tok.t === '(') {
      i++;
      const inner = parseOr();
      if (tokens[i]?.t === ')') i++; // kapanmayan parantez hoş görülür
      return inner;
    }
    return null; // fazladan operatör ya da ')': çağıran atlar
  };
  const parts: PrereqExpr[] = [];
  while (i < tokens.length) {
    const before = i;
    const e = parseOr();
    if (e) parts.push(e);
    if (i === before) i++; // ilerleme yoksa jetonu atla
  }
  const expr = flat('and', parts);
  return expr && prereqCodes(expr).length ? expr : null;
}

export function prereqCodes(e: PrereqExpr | null): string[] {
  if (!e || e.type === 'other') return [];
  if (e.type === 'course') return [e.code];
  return [...new Set(e.items.flatMap(prereqCodes))];
}

function render(e: PrereqExpr, nested = false): string {
  if (e.type === 'course') return e.code;
  if (e.type === 'other') return e.text;
  const s = e.items.map((x) => render(x, true)).join(e.type === 'and' ? ' ve ' : ' veya ');
  return nested && e.type === 'or' ? `(${s})` : s;
}

/** true: karşılandı, false: karşılanmadı, null: doğrulanamaz (ders dışı koşul). */
function evaluate(e: PrereqExpr, ok: (code: string) => boolean): boolean | null {
  if (e.type === 'course') return ok(e.code);
  if (e.type === 'other') return null;
  const vals = e.items.map((x) => evaluate(x, ok));
  if (e.type === 'and') return vals.includes(false) ? false : vals.every((v) => v === null) ? null : true;
  return vals.includes(true) ? true : vals.every((v) => v === null) ? null : false;
}

/** Karşılanmayan parçalar (en üst "ve" düzeyinde), okunur metin olarak. Hepsi tamamsa []. */
export function unmetParts(e: PrereqExpr | null, ok: (code: string) => boolean): string[] {
  if (!e || evaluate(e, ok) !== false) return [];
  const parts = e.type === 'and' ? e.items : [e];
  return parts.filter((p) => evaluate(p, ok) === false).map((p) => render(p));
}
