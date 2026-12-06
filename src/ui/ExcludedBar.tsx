interface Props {
  items: { courseCode: string; sectionId: string }[];
  onRestore(courseCode: string, sectionId: string): void;
  onRestoreAll(): void;
}

/**
 * "Dolu" diye dışarıda bırakılan section'lar. Program kalmasa da görünür: öğrenci her zaman geri dönebilsin.
 */
export function ExcludedBar({ items, onRestore, onRestoreAll }: Props) {
  if (items.length === 0) return null;
  return (
    <section className="excluded-bar" aria-label="Dışarıda bıraktığın section’lar">
      <p className="excluded-text">
        <b>Dışarıda bıraktığın section’lar.</b> Bu section’lar programlara konmuyor; dolu değilse geri al.
      </p>
      <div className="excluded-list">
        {items.map((x) => (
          <button
            key={x.sectionId}
            type="button"
            className="chip excluded-chip"
            aria-label={`${x.sectionId} geri al`}
            onClick={() => onRestore(x.courseCode, x.sectionId)}
          >
            {x.sectionId} <span aria-hidden="true">↺ Geri al</span>
          </button>
        ))}
        {items.length > 1 && (
          <button type="button" className="link" onClick={onRestoreAll}>
            Hepsini geri al
          </button>
        )}
      </div>
    </section>
  );
}
