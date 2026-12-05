import { useActiveSection } from './activeSection.ts';

export type Section = 'dersler' | 'tercihler' | 'program';

interface Props {
  cartCount: number;
  /** null = henüz sonuç yok */
  programCount: number | null;
  running: boolean;
  onGo(section: Section): void;
}

/**
 * Telefonda alt gezinme çubuğu: uzun sayfada derslere, tercihlere ve programa tek dokunuşla gidilir.
 * Geniş ekranda CSS ile gizlenir (iki sütunlu düzende hepsi zaten görünür).
 */
// İç içe: "tercihler" "dersler"in içinde; önce gelen kazanır.
const ORDER = ['tercihler', 'program', 'dersler'] as const;

export function MobileNav({ cartCount, programCount, running, onGo }: Props) {
  const active = useActiveSection(ORDER);
  const current = (section: Section) => (active === section ? { 'aria-current': 'true' as const } : {});
  const program = running ? '…' : programCount === null ? '' : String(programCount);
  return (
    <nav className="mobile-nav" aria-label="Bölümler">
      <button type="button" {...current('dersler')} onClick={() => onGo('dersler')}>
        Dersler{cartCount > 0 && <span className="nav-count">{cartCount}</span>}
      </button>
      <button type="button" {...current('tercihler')} onClick={() => onGo('tercihler')}>
        Tercihler
      </button>
      <button type="button" className="nav-program" {...current('program')} onClick={() => onGo('program')}>
        Program{program && <span className="nav-count">{program}</span>}
      </button>
    </nav>
  );
}
