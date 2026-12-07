import type { Course } from '../data/schema.ts';
import type { Schedule } from '../solver/solve.ts';
import { DAY_NAMES, hourLabel, sessionLabel } from '../ui/format.ts';

/** Danışmana gönderilecek düz metin: dersler, section saatleri, çakışmalar. */
export function advisorText(
  s: Schedule,
  courses: Course[],
  termLabel: string,
  /** G-193: ders için ön koşul uyarısı (ders durumu yüklüyse) */
  warnFor?: (code: string) => string | null,
): string {
  const byCode = new Map(courses.map((c) => [c.code, c]));
  const lines = [`Ders programı planım (${termLabel})`, ''];
  for (const o of s.options) {
    const c = byCode.get(o.courseCode);
    lines.push(`${o.courseCode}${c?.name ? ` ${c.name}` : ''}`);
    for (const id of o.sectionIds) {
      const sec = c?.sections.find((x) => x.id === id);
      if (!sec) continue;
      const when = sec.sessions.length
        ? sec.sessions.map((x) => `${sessionLabel(x)}${x.room ? ` (${x.room})` : ''}`).join(', ')
        : 'Online';
      lines.push(`  ${sec.code}: ${when}`);
    }
  }
  lines.push('');
  // G-193: toplam AKTS ve ön koşul uyarıları
  const ects = s.options.reduce((n, o) => n + (byCode.get(o.courseCode)?.ects ?? 0), 0);
  if (ects > 0) lines.push(`Toplam: ${ects} AKTS`);
  for (const o of s.options) {
    const w = warnFor?.(o.courseCode);
    if (w) lines.push(`${o.courseCode}: ${w}`);
  }
  if (s.droppedCourses.length) lines.push(`Sığmadığı için çıkarılan: ${s.droppedCourses.join(', ')}`);
  const cross = s.options.filter((o) => o.crossLab).map((o) => o.courseCode);
  if (cross.length) lines.push(`Başka section'ın labı (hoca onayı gerekir): ${cross.join(', ')}`);
  if (s.conflictSlots.length) {
    lines.push(
      `Çakışmalar (onayınız gerekir): ${s.conflictSlots
        .map((c) => `${DAY_NAMES[c.day]} ${hourLabel(c.hour)} — ${c.courses.join(', ')}`)
        .join('; ')}`,
    );
    lines.push("Clashless ile hazırlandı; saatler SIS'ten doğrulanmalıdır.");
  } else {
    lines.push("Çakışma yok. Clashless ile hazırlandı; saatler SIS'ten doğrulanmalıdır.");
  }
  return lines.join('\n');
}
