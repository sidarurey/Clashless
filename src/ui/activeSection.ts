import { useEffect, useState } from 'react';

/**
 * Ekranın üst-orta bandında görünen bölüm (alt çubukta vurgulanır). İç içe bölümlerde listede önce gelen kazanır
 * (ör. "tercihler", "dersler"in içindedir). IntersectionObserver yoksa null döner ve hiçbir şey vurgulanmaz.
 */
export function useActiveSection<T extends string>(ids: readonly T[]): T | null {
  const [active, setActive] = useState<T | null>(null);
  const key = ids.join('|');
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        setActive(ids.find((id) => visible.has(id)) ?? null);
      },
      // Ekranın üstten %30 ile %40'ı arasındaki ince bant: kullanıcının okuduğu yer.
      { rootMargin: '-30% 0px -60% 0px' },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ids içeriği key ile izleniyor
  }, [key]);
  return active;
}
