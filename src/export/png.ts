import type { Course, Day } from '../data/schema.ts';
import type { CourseOption } from '../solver/options.ts';
import type { ConflictSlot } from '../solver/solve.ts';
import { colorIndex, DAY_NAMES, DAY_SHORT, hourLabel } from '../ui/format.ts';

export interface LayoutBlock {
  col: number;
  row: number;
  rows: number;
  label: string;
  sub: string;
  color: number;
  conflict: boolean;
  /** Aynı gün üst üste binen bloklar yan yana şeritlere bölünür */
  lane: number;
  lanes: number;
}

export interface GridLayout {
  days: Day[];
  hours: number[];
  blocks: LayoutBlock[];
  /** G-108: lejant, kod → ad */
  legend?: { code: string; name: string; color: number }[];
  /** G-109: özet satırı ("4 ders · 3 gün · çakışma yok") */
  summary?: string;
}

/** Programın resim düzeni: gün sütunları, saat satırları ve ardışık saatleri birleştirilmiş bloklar. */
export function gridLayout(
  options: CourseOption[],
  courses: Course[],
  conflicts: ConflictSlot[],
): GridLayout {
  const byId = new Map(courses.flatMap((c) => c.sections.map((s) => [s.id, s] as const)));
  const conflictSet = new Set(conflicts.map((c) => `${c.day}-${c.hour}`));
  const raw: { day: Day; from: number; to: number; label: string; sub: string; color: number }[] = [];
  for (const o of options)
    for (const id of o.sectionIds) {
      const s = byId.get(id);
      if (!s) continue;
      for (const sess of s.sessions) {
        const hs = [...sess.hours].sort((a, b) => a - b);
        let start = hs[0]!;
        for (let i = 1; i <= hs.length; i++) {
          if (i === hs.length || hs[i] !== hs[i - 1]! + 1) {
            raw.push({
              day: sess.day,
              from: start,
              to: hs[i - 1]!,
              label: id,
              sub: sess.room,
              color: colorIndex(o.courseCode),
            });
            start = hs[i]!;
          }
        }
      }
    }
  const weekend = raw.some((r) => r.day >= 5);
  const days = (weekend ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4]) as Day[];
  const last = Math.max(17, ...raw.map((r) => r.to));
  const hours = Array.from({ length: last - 9 + 1 }, (_, i) => 9 + i);
  const blocks: LayoutBlock[] = raw.map((r) => {
    let conflict = false;
    for (let h = r.from; h <= r.to; h++) if (conflictSet.has(`${r.day}-${h}`)) conflict = true;
    return {
      col: days.indexOf(r.day),
      row: r.from - 9,
      rows: r.to - r.from + 1,
      label: r.label,
      sub: r.sub,
      color: r.color,
      conflict,
      lane: 0,
      lanes: 1,
    };
  });
  // Şerit ataması: aynı gün çakışan blokları yan yana diz (çakışmalı programda biri ötekini örtmesin).
  for (const col of new Set(blocks.map((b) => b.col))) {
    const dayBlocks = blocks.filter((b) => b.col === col).sort((a, b) => a.row - b.row);
    const groups: LayoutBlock[][] = [];
    for (const b of dayBlocks) {
      const g = groups.find((gr) => gr.some((x) => x.row < b.row + b.rows && b.row < x.row + x.rows));
      if (g) g.push(b);
      else groups.push([b]);
    }
    for (const g of groups) g.forEach((b, i) => Object.assign(b, { lane: i, lanes: g.length }));
  }
  const legend = options.map((o) => ({
    code: o.courseCode,
    name: courses.find((c) => c.code === o.courseCode)?.name ?? '',
    color: colorIndex(o.courseCode),
  }));
  const usedDays = new Set(raw.map((r) => r.day)).size;
  const summary = [
    `${options.length} ders`,
    `${usedDays} gün`,
    conflicts.length ? `${conflicts.length} saat çakışma` : 'çakışma yok',
  ].join(' · ');
  return { days, hours, blocks, legend, summary };
}

const FILL = ['#dbe7ff', '#dff3e4', '#fde8d4', '#efe3fb', '#d9f3f4', '#fbe1ea', '#f1f0d2', '#e3e8ee'];
const INK = ['#1f3d99', '#1f6b3a', '#8a4410', '#5b2a8c', '#145e63', '#8c1f45', '#5e5a12', '#2e3a48'];

export type PngFormat = 'genis' | 'hikaye';

/** Lejant satır yüksekliği (genis ölçeğinde) */
const LEGEND_ROW = 18;

/** Resim ölçüleri. "hikaye": telefon hikâyesi/galeri için dikey 1080×1920; tablo tüm alana yayılır. */
export function pngGeometry(layout: GridLayout, format: PngFormat = 'genis') {
  if (format === 'genis') {
    const colW = 180;
    const rowH = 44;
    const left = 64;
    const top = 76;
    return {
      colW,
      rowH,
      left,
      top,
      W: left + colW * layout.days.length + 16,
      H: top + rowH * layout.hours.length + 40 + LEGEND_ROW * (layout.legend?.length ?? 0),
      scale: 2,
      f: 1,
    };
  }
  const W = 1080;
  const H = 1920;
  const left = 110;
  const top = 260;
  const bottom = 120 + LEGEND_ROW * 2 * (layout.legend?.length ?? 0);
  const colW = (W - left - 30) / layout.days.length;
  const rowH = (H - top - bottom) / layout.hours.length;
  // Yazı boyutu: dar sütunda taşmasın, kısa satırda sıkışmasın.
  const f = Math.max(1.4, Math.min(2.4, colW / 120, rowH / 44));
  return { colW, rowH, left, top, W, H, scale: 1, f };
}

/** Düzeni bir tuvale çizer ve PNG Blob'u döndürür (tarayıcıda). */
export async function renderPng(
  layout: GridLayout,
  title: string,
  format: PngFormat = 'genis',
): Promise<Blob> {
  const { colW, rowH, left, top, W, H, scale, f } = pngGeometry(layout, format);
  const px = (n: number) => Math.round(n * f);
  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = H * scale;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Tarayıcı resim oluşturmayı desteklemiyor.');
  g.scale(scale, scale);
  g.fillStyle = '#f4f6f5';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#1b2430';
  g.font = `800 ${px(22)}px "Schibsted Grotesk", system-ui, sans-serif`;
  g.fillText('Clashless', px(16), px(32));
  g.font = `500 ${px(14)}px system-ui, sans-serif`;
  g.fillStyle = '#5b6573';
  g.fillText(title, px(16), px(54));
  g.font = `600 ${px(12)}px system-ui, sans-serif`;
  layout.days.forEach((d, i) =>
    g.fillText(format === 'hikaye' ? DAY_SHORT[d] : DAY_NAMES[d], left + i * colW + 8, top - px(8)),
  );
  layout.hours.forEach((h, r) => {
    g.fillStyle = '#5b6573';
    g.fillText(hourLabel(h), 12, top + r * rowH + px(16));
    g.strokeStyle = '#d9dfe2';
    g.beginPath();
    g.moveTo(left, top + r * rowH);
    g.lineTo(W - (format === 'hikaye' ? 30 : 16), top + r * rowH);
    g.stroke();
  });
  for (const b of layout.blocks) {
    const laneW = colW / b.lanes;
    const x = left + b.col * colW + b.lane * laneW + 3;
    const y = top + b.row * rowH + 3;
    const h = b.rows * rowH - 6;
    g.fillStyle = FILL[b.color]!;
    g.fillRect(x, y, laneW - 6, h);
    if (b.conflict) {
      g.strokeStyle = '#d6334b';
      g.lineWidth = 2;
      g.strokeRect(x, y, laneW - 6, h);
      g.lineWidth = 1;
    }
    g.fillStyle = INK[b.color]!;
    g.font = `700 ${px(12)}px system-ui, sans-serif`;
    g.fillText(b.label, x + 6, y + px(16), laneW - 18);
    g.font = `400 ${px(11)}px system-ui, sans-serif`;
    g.fillText(b.sub, x + 6, y + px(31), laneW - 18);
  }
  // G-108: lejant (kod → ad)
  const legendTop = top + layout.hours.length * rowH + px(10);
  (layout.legend ?? []).forEach((l, i) => {
    const y = legendTop + i * px(LEGEND_ROW);
    g.fillStyle = FILL[l.color]!;
    g.fillRect(px(16), y, px(12), px(12));
    g.fillStyle = '#1b2430';
    g.font = `400 ${px(11)}px system-ui, sans-serif`;
    g.fillText(`${l.code}${l.name ? ` — ${l.name}` : ''}`, px(34), y + px(10), W - px(50));
  });
  // G-109: dikey resimde başlığın altında özet satırı
  if (format === 'hikaye' && layout.summary) {
    g.fillStyle = '#1b2430';
    g.font = `600 ${px(14)}px system-ui, sans-serif`;
    g.fillText(layout.summary, px(16), px(78));
  }
  g.fillStyle = '#5b6573';
  g.font = `400 ${px(11)}px system-ui, sans-serif`;
  g.fillText("Resmi değildir. Saatleri SIS'ten doğrulayın.", px(16), H - px(14));
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Resim oluşturulamadı.'))), 'image/png'),
  );
}
