import type { Course } from '../data/schema.ts';
import { unlocks } from '../student/progress.ts';

const LABEL: Record<string, string> = { 'Ara Sınav': 'Ara sınav', 'Dönem Sonu Sınavı': 'Final' };

/** Dersin ECTS ayrıntısı: not dağılımı, devam şartı, haftalık konular, ön koşul ve geçince açılan dersler. */
export function CourseDetailCard({ course, courses }: { course: Course; courses: Course[] }) {
  const d = course.detail;
  const prereq = course.prereqText ?? d?.prereqText;
  const opens = unlocks(course.code, courses);
  if (!d && !prereq && opens.length === 0)
    return <p className="muted small">Bu dersin ayrıntısı henüz eklenmedi.</p>;
  return (
    <div className="course-detail">
      {d && d.assessment.length > 0 && (
        <p className="small">
          <b>Not: </b>
          {d.assessment.map((a) => `${LABEL[a.type] ?? a.type} %${a.percent}`).join(' · ')}
        </p>
      )}
      {d?.policyText && <p className="small">{d.policyText}</p>}
      {prereq && <p className="small">{`Ön koşul: ${prereq}`}</p>}
      {opens.length > 0 && <p className="small">{`Geçince açılır: ${opens.join(', ')}`}</p>}
      {d && d.weeklyTopics.length > 0 && (
        <details>
          <summary className="small">Haftalık konular ({d.weeklyTopics.length})</summary>
          <ol className="small topics">
            {d.weeklyTopics.map((t) => (
              <li key={t.week}>{t.topic}</li>
            ))}
          </ol>
        </details>
      )}
      {course.sourceUrl && (
        <p className="small">
          <a href={course.sourceUrl} target="_blank" rel="noreferrer">
            ECTS sayfası
          </a>
        </p>
      )}
    </div>
  );
}
