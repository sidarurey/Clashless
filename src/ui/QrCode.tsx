import { useEffect, useState } from 'react';

/** Metni QR kod olarak çizer (SVG). Kütüphane yalnız gerektiğinde yüklenir. */
export function QrCode({ text, label, size = 220 }: { text: string; label: string; size?: number }) {
  const [path, setPath] = useState<{ d: string; n: number } | null>(null);
  useEffect(() => {
    let cancelled = false;
    void import('qrcode-generator').then(({ default: qrcode }) => {
      const qr = qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      const n = qr.getModuleCount();
      let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
      if (!cancelled) setPath({ d, n });
    });
    return () => {
      cancelled = true;
    };
  }, [text]);
  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={path ? `-2 -2 ${path.n + 4} ${path.n + 4}` : '0 0 1 1'}
      className="qr"
      shapeRendering="crispEdges"
    >
      <rect x="-2" y="-2" width="100%" height="100%" fill="#fff" />
      {path && <path d={path.d} fill="#000" />}
    </svg>
  );
}
