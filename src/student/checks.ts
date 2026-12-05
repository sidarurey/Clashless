// Kayıt öncesi son kontrol: SIS'e girmeden önce programda eksik ya da sorunlu bir şey var mı, tek listede.
import { assignSlots } from './suggestions.ts';

export interface Check {
  ok: boolean;
  text: string;
}

export interface CheckInput {
  /** Gösterilen programdaki dersler */
  scheduleCodes: string[];
  /** Sepette olup programa sığmayan dersler */
  droppedCodes: string[];
  conflictHours: number;
  /** Bu dönem açılan zorunlu alttan dersler (ders durumu yoksa boş) */
  retakes: string[];
  /** Bu dönem doldurulabilecek seçmeli boşluklar; ders durumu yoksa null */
  electiveSlots: { slot: string; options: string[] }[] | null;
  ects: number;
  ectsLimit: number | null;
  /** Ön koşulu eksik görünen sepet dersleri */
  prereqMissing: string[];
}

const list = (codes: string[]) => codes.join(', ');

export function preRegistrationChecks(p: CheckInput): Check[] {
  const checks: Check[] = [];
  const inSchedule = new Set(p.scheduleCodes);
  if (p.retakes.length) {
    const missing = p.retakes.filter((c) => !inSchedule.has(c));
    checks.push(
      missing.length
        ? { ok: false, text: `Alttan ders programda yok: ${list(missing)}` }
        : { ok: true, text: `Alttan dersler programda (${p.retakes.length})` },
    );
  }
  checks.push(
    p.droppedCodes.length
      ? { ok: false, text: `Programa sığmayan: ${list(p.droppedCodes)}` }
      : { ok: true, text: 'Sepetteki bütün dersler programda' },
  );
  if (p.electiveSlots?.length) {
    const filled = assignSlots(
      p.electiveSlots.map((s) => ({ ...s, credits: 0, known: true })),
      p.scheduleCodes,
    );
    const empty = p.electiveSlots.filter((_, i) => filled[i] === null).map((s) => s.slot);
    checks.push(
      empty.length
        ? { ok: false, text: `Dolmayan seçmeli boşluk: ${list(empty)}` }
        : { ok: true, text: `Seçmeli boşlukların dolu (${p.electiveSlots.length})` },
    );
  }
  // AKTS verisi olmayan derslerde toplam 0 görünür: yanıltmasın diye o durumda satır yok.
  if (p.ectsLimit === null) {
    if (p.ects > 0) checks.push({ ok: true, text: `AKTS: ${p.ects} (sınır girilmedi)` });
  } else
    checks.push(
      p.ects > p.ectsLimit
        ? { ok: false, text: `AKTS sınırı aşılıyor: ${p.ects} / ${p.ectsLimit}` }
        : { ok: true, text: `AKTS: ${p.ects} / ${p.ectsLimit}` },
    );
  checks.push(
    p.prereqMissing.length
      ? { ok: false, text: `Ön koşul eksik: ${list(p.prereqMissing)}` }
      : { ok: true, text: 'Bilinen ön koşullar tamam' },
  );
  checks.push(
    p.conflictHours > 0
      ? { ok: false, text: `${p.conflictHours} saat çakışma var: SIS onay isteyebilir` }
      : { ok: true, text: 'Çakışma yok' },
  );
  return checks;
}
