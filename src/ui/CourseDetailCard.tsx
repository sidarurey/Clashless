import { PrereqMap } from './PrereqMap.tsx';
import type { Course } from '../data/schema.ts';
import { unlocks } from '../student/progress.ts';

const LABEL: Record<string, string> = { 'Ara Sınav': 'Ara sınav', 'Dönem Sonu Sınavı': 'Final' };

/** Dersin ECTS ayrıntısı: not dağılımı, devam şartı, haftalık konular, ön koşul ve geçince açılan dersler. */
export function CourseDetailCard({
  course,
  courses,
  electiveLists = [],
}: {
  course: Course;
  courses: Course[];
  /** G-081: dersin geçtiği seçmeli listeleri */
  electiveLists?: { name: string; codes: string[] }[];
}) {
  const d = course.detail;
  const prereq = course.prereqText ?? d?.prereqText;
  const opens = unlocks(course.code, courses);
  const lists = electiveLists.filter((l) => l.codes.includes(course.code)).map((l) => l.name);
  if (!d && !prereq && opens.length === 0 && lists.length === 0)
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
      {opens.length > 0 && <PrereqMap code={course.code} courses={courses} />}
      {lists.length > 0 && <p className="small">{`Seçmeli listeleri: ${lists.join(', ')}`}</p>}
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
