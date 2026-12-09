import { useState, type ReactNode } from 'react';
import type { Course } from '../data/schema.ts';
import type { CourseOption } from '../solver/options.ts';
import type { CartItem } from '../solver/solve.ts';
import { colorIndex } from './format.ts';
import { tip } from './tip.ts';
import { SectionPicker } from './SectionPicker.tsx';

interface Props {
  items: CartItem[];
  courses: Course[];
  /** Gösterilen programdaki seçenekler (uyarılar bunlara göre). */
  chosen: CourseOption[];
  onRemove(code: string): void;
  onToggleRequired(code: string): void;
  onCrossLab(code: string, value: boolean): void;
  onPin(code: string, sectionId: string): void;
  onExclude(code: string, sectionId: string): void;
  /** G-033: isteğe bağlı dersin önceliğini değiştir (-1 yukarı, +1 aşağı) */
  onMove?(code: string, dir: -1 | 1): void;
  /** Ders başına ek bilgi (zorluk rozeti vb.). */
  extra?: (code: string) => ReactNode;
}

export function Cart({
  items,
  courses,
  chosen,
  onRemove,
  onToggleRequired,
  onCrossLab,
  onPin,
  onExclude,
  onMove,
  extra,
}: Props) {
  const optionalCodes = items.filter((i) => !i.required).map((i) => i.courseCode);
  const [open, setOpen] = useState<string | null>(null);
  const byCode = new Map(courses.map((c) => [c.code, c]));

  if (items.length === 0) return <p className="muted empty">Almak istediğin dersleri arayıp ekle.</p>;

  return (
    <ul className="cart">
      {items.map((item) => {
        const course = byCode.get(item.courseCode);
        const isOpen = open === item.courseCode;
        return (
          <li key={item.courseCode} className={`cart-item c${colorIndex(item.courseCode)}`}>
            <div className="cart-row">
              <span className="cart-title" title={`${item.courseCode} ${course?.name ?? ''}`.trim()}>
                <b>{item.courseCode}</b> <span className="muted">{course?.name ?? 'bu dönemde yok'}</span>
              </span>
              <button
                type="button"
                className={`chip ${item.required ? 'chip-on' : ''}`}
                aria-pressed={item.required}
                onClick={() => onToggleRequired(item.courseCode)}
                {...tip(
                  item.required
                    ? 'Program bu ders olmadan kurulmaz'
                    : 'Programa sığmazsa bu ders bırakılabilir',
                )}
              >
                {item.required ? 'Zorunlu' : 'İsteğe bağlı'}
              </button>
              {onMove && !item.required && optionalCodes.length > 1 && (
                <>
                  <button
                    type="button"
                    className="icon"
                    aria-label={`${item.courseCode} önceliğini yükselt`}
                    disabled={optionalCodes[0] === item.courseCode}
                    {...tip('Sığmazsa daha geç bırakılır')}
                    onClick={() => onMove(item.courseCode, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="icon"
                    aria-label={`${item.courseCode} önceliğini düşür`}
                    disabled={optionalCodes.at(-1) === item.courseCode}
                    {...tip('Sığmazsa önce bu bırakılır')}
                    onClick={() => onMove(item.courseCode, 1)}
                  >
                    ↓
                  </button>
                </>
              )}
              <button
                type="button"
                className="icon"
                aria-label={`${item.courseCode} dersini çıkar`}
                {...tip('Dersi sepetten çıkarır')}
                onClick={() => onRemove(item.courseCode)}
              >
                ×
              </button>
            </div>
            {extra?.(item.courseCode)}
            {course && (
              <>
                <button
                  type="button"
                  className="link"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : item.courseCode)}
                >
                  Section'lar ({course.sections.length})
                </button>
                {isOpen && (
                  <div className="cart-detail">
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={item.allowCrossLab}
                        onChange={(e) => onCrossLab(item.courseCode, e.target.checked)}
                      />
                      Başka section'ın labına izin ver (hoca onayı gerekir)
                    </label>
                    <SectionPicker
                      course={course}
                      chosen={chosen}
                      pinned={item.pinnedSectionIds}
                      excluded={item.excludedSectionIds}
                      onPin={(id) => onPin(item.courseCode, id)}
                      onExclude={(id) => onExclude(item.courseCode, id)}
                    />
                  </div>
                )}
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}
