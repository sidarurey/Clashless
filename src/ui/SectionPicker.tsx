import { sectionKind, type Course, type SectionKind } from '../data/schema.ts';
import type { CourseOption } from '../solver/options.ts';
import { warningsForSection } from '../solver/warnings.ts';
import { sessionLabel, slotsSentence } from './format.ts';

const KIND_LABEL: Record<SectionKind, string> = { teori: 'teori', lab: 'lab', ps: 'PS', uygulama: 'lab/PS' };

interface Props {
  course: Course;
  /** Diğer derslerin şu an seçili seçenekleri. */
  chosen: CourseOption[];
  pinned?: string[];
  excluded?: string[];
  onPin(sectionId: string): void;
  onExclude(sectionId: string): void;
}

export function SectionPicker({ course, chosen, pinned = [], excluded = [], onPin, onExclude }: Props) {
  return (
    <ul className="sections">
      {course.sections.map((s) => {
        const warnings = warningsForSection(s, course.code, chosen);
        const isPinned = pinned.includes(s.id);
        const isExcluded = excluded.includes(s.id);
        return (
          <li key={s.id} className={`section ${isExcluded ? 'is-excluded' : ''}`}>
            <div className="section-head">
              <span className="section-code">
                {s.code}
                {s.parent && <span className="section-kind"> {KIND_LABEL[sectionKind(s)]}</span>}
              </span>
              <span className="section-actions">
                <button type="button" aria-pressed={isPinned} onClick={() => onPin(s.id)}>
                  {isPinned ? 'Sabit' : 'Sabitle'}
                </button>
                <button type="button" aria-pressed={isExcluded} onClick={() => onExclude(s.id)}>
                  {isExcluded ? 'Hariç' : 'Hariç tut'}
                </button>
              </span>
            </div>
            {s.sessions.length === 0 ? (
              <p className="section-time">Online / saatsiz</p>
            ) : (
              s.sessions.map((x, i) => (
                <p key={i} className="section-time">
                  {sessionLabel(x)}
                  {(x.room || x.instructors.length > 0) && (
                    <span className="section-meta">
                      {' · '}
                      {[x.room, x.instructors.join(', ')].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </p>
              ))
            )}
            {warnings.map((w) => (
              <p key={w.sectionId} className="warn">
                {`⚠ ${w.courseCode} ile ${slotsSentence(w.slots)} çakışır`}
              </p>
            ))}
          </li>
        );
      })}
    </ul>
  );
}
