import type { Course } from '../data/schema.ts';

const LABEL: Record<string, string> = { 'Ara Sınav': 'Ara sınav', 'Dönem Sonu Sınavı': 'Final' };

/** K-032: sepetteki derslerin değerlendirme oranları yan yana (ECTS ayrıntısı olan dersler). */
export function AssessmentCompare({ courses }: { courses: Course[] }) {
  const withData = courses.filter((c) => c.detail && c.detail.assessment.length > 0);
  if (withData.length < 2) return null;
  const types = [...new Set(withData.flatMap((c) => c.detail!.assessment.map((a) => a.type)))];
  return (
    <details className="assess-compare">
      <summary className="small">Değerlendirmeleri karşılaştır ({withData.length} ders)</summary>
      <div className="table-scroll">
        <table className="small">
          <caption className="sr-only">Sepetteki derslerin not dağılımı, yüzde</caption>
          <thead>
            <tr>
              <th scope="col">Ders</th>
              {types.map((t) => (
                <th key={t} scope="col">
                  {LABEL[t] ?? t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {withData.map((c) => (
              <tr key={c.code}>
                <th scope="row">{c.code}</th>
                {types.map((t) => {
                  const p = c
                    .detail!.assessment.filter((a) => a.type === t)
                    .reduce((n, a) => n + a.percent, 0);
                  return <td key={t}>{p ? `%${p}` : '–'}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
