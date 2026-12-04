/** ECTS ön koşul ifadeleri: "( MATH 217 veya MATH 259 ) ve MATH 240". "ve", "veya"dan önce bağlar. */
export type PrereqExpr =
  | { type: 'course'; code: string }
  | { type: 'and'; items: PrereqExpr[] }
  | { type: 'or'; items: PrereqExpr[] };

type Token = { t: 'code'; v: string } | { t: 'and' } | { t: 'or' } | { t: '(' } | { t: ')' };

const TOKEN = /\(|\)|[A-ZÇĞİÖŞÜ]{1,5}(?:\/[A-Z])? \d{3}[A-Z]?|\bveya\b|\bve\b|\bor\b|\band\b/giu;

function tokenize(text: string): Token[] {
  const out: Token[] = [];
  for (const m of text.matchAll(TOKEN)) {
    const s = m[0];
    const low = s.toLocaleLowerCase('tr');
    if (s === '(' || s === ')') out.push({ t: s });
    else if (low === 've' || low === 'and') out.push({ t: 'and' });
    else if (low === 'veya' || low === 'or') out.push({ t: 'or' });
    else out.push({ t: 'code', v: s.toLocaleUpperCase('tr') });
  }
  return out;
}

export function parsePrereq(text: string | undefined): PrereqExpr | null {
  const tokens = tokenize(text ?? '');
  if (!tokens.some((t) => t.t === 'code')) return null;
  let i = 0;
  const peek = () => tokens[i];
  const flat = (type: 'and' | 'or', items: PrereqExpr[]): PrereqExpr =>
    items.length === 1 ? items[0]! : { type, items };

  // or := and ('veya' and)* ; and := atom ('ve' atom)* ; atom := code | '(' or ')'
  const parseOr = (): PrereqExpr | null => {
    const items: PrereqExpr[] = [];
    const first = parseAnd();
    if (first) items.push(first);
    while (peek()?.t === 'or') {
      i++;
      const next = parseAnd();
      if (next) items.push(next);
    }
    return items.length ? flat('or', items) : null;
  };
  const parseAnd = (): PrereqExpr | null => {
    const items: PrereqExpr[] = [];
    const first = parseAtom();
    if (first) items.push(first);
    while (peek()?.t === 'and') {
      i++;
      const next = parseAtom();
      if (next) items.push(next);
    }
    return items.length ? flat('and', items) : null;
  };
  const parseAtom = (): PrereqExpr | null => {
    const tok = peek();
    if (!tok) return null;
    if (tok.t === 'code') {
      i++;
      return { type: 'course', code: tok.v };
    }
    if (tok.t === '(') {
      i++;
      const inner = parseOr();
      if (peek()?.t === ')') i++; // kapanmayan parantez hoş görülür
      return inner;
    }
    i++; // beklenmeyen jeton: atla
    return parseAtom();
  };

  const expr = parseOr();
  // Ayrıştırılamayan kalan jetonlarda kodları kaybetme: hepsini "ve" ile ekle.
  const rest = tokens.slice(i).filter((t): t is { t: 'code'; v: string } => t.t === 'code');
  if (!expr) return null;
  return rest.length
    ? { type: 'and', items: [expr, ...rest.map((r) => ({ type: 'course' as const, code: r.v }))] }
    : expr;
}

export function prereqCodes(e: PrereqExpr | null): string[] {
  if (!e) return [];
  if (e.type === 'course') return [e.code];
  return [...new Set(e.items.flatMap(prereqCodes))];
}

function render(e: PrereqExpr, nested = false): string {
  if (e.type === 'course') return e.code;
  const s = e.items.map((x) => render(x, true)).join(e.type === 'and' ? ' ve ' : ' veya ');
  return nested && e.type === 'or' ? `(${s})` : s;
}

function holds(e: PrereqExpr, ok: (code: string) => boolean): boolean {
  if (e.type === 'course') return ok(e.code);
  return e.type === 'and' ? e.items.every((x) => holds(x, ok)) : e.items.some((x) => holds(x, ok));
}

/** Karşılanmayan parçalar (en üst "ve" düzeyinde), okunur metin olarak. Hepsi tamamsa []. */
export function unmetParts(e: PrereqExpr | null, ok: (code: string) => boolean): string[] {
  if (!e || holds(e, ok)) return [];
  const parts = e.type === 'and' ? e.items : [e];
  return parts.filter((p) => !holds(p, ok)).map((p) => render(p));
}
