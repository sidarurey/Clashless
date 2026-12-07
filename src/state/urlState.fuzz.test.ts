import { decodeState, encodeState } from './urlState.ts';
import { DEFAULT_PREFS } from '../solver/solve.ts';

// G-184: bozuk link girdileri çökertmez; ya null ya geçerli durum döner.
function rand(seed: number) {
  let x = seed;
  return () => (x = (x * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
}

describe('decodeState fuzz', () => {
  const good = encodeState({
    termId: '2026-1',
    cart: [{ courseCode: 'CMPE 351', required: true, allowCrossLab: false }],
    prefs: DEFAULT_PREFS,
  });
  const known = new Set(['CMPE 351']);
  it('rastgele bozulmuş linklerde çökme yok', () => {
    const r = rand(7);
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_=%.';
    for (let i = 0; i < 500; i++) {
      const chars = [...good];
      const edits = 1 + Math.floor(r() * 5);
      for (let k = 0; k < edits; k++) {
        const at = Math.floor(r() * chars.length);
        const op = r();
        if (op < 0.33) chars.splice(at, 1);
        else if (op < 0.66) chars[at] = alphabet[Math.floor(r() * alphabet.length)]!;
        else chars.splice(at, 0, alphabet[Math.floor(r() * alphabet.length)]!);
      }
      const out = decodeState(chars.join(''), known);
      if (out !== null) expect(Array.isArray(out.state.cart)).toBe(true);
    }
  });
  it('tamamen rastgele ve uç girdiler', () => {
    for (const s of ['', '%', '%%%', '{}', 'null', '😀', 'a'.repeat(10000), btoa('{"t":1}'), btoa('[]')])
      expect(() => decodeState(s, known)).not.toThrow();
  });
});
