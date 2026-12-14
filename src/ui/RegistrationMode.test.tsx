// Kayıt günü ilerlemesi: SIS'te eklenen dersleri işaretle. Cihazda kalıcı, dönem başına, ders başına.
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Course } from '../data/schema.ts';
import { buildOptions } from '../solver/options.ts';
import type { Schedule } from '../solver/solve.ts';
import { CMPE351, mkOneHour as mk } from '../test-data/courses.ts';
import { RegistrationMode } from './RegistrationMode.tsx';

const A = mk('AA 101', [
  ['01', 0, 9],
  ['02', 1, 9],
]);
const B = mk('BB 101', [['01', 2, 9]]);
const C = mk('CC 101', [['01', 3, 9]]);
const sched = (a: number): Schedule => ({
  options: [buildOptions(A)[a]!, buildOptions(B)[0]!],
  droppedCourses: [],
  conflictSlots: [],
  score: a,
});
const mode = (s: Schedule, termId = '2026-2', courses: Course[] = [A, B]) => (
  <RegistrationMode
    schedule={s}
    schedules={[s]}
    courses={courses}
    termId={termId}
    termLabel="Bahar"
    shareUrl="https://x"
    onClose={() => {}}
  />
);
const box = (code: string) => screen.getByRole('checkbox', { name: `${code} SIS'te eklendi` });

describe('çapraz lab etiketi (G-013)', () => {
  beforeEach(() => localStorage.clear());

  it('çapraz lab satırında "hoca onayı gerekir" yazar, diğerlerinde yazmaz', () => {
    const s = sched(0);
    const cross = { ...s, options: [{ ...s.options[0]!, crossLab: true }, s.options[1]!] };
    render(mode(cross));
    expect(
      within(screen.getByRole('listitem', { name: 'AA 101' })).getByText(/hoca onayı gerekir/),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('listitem', { name: 'BB 101' })).queryByText(/hoca onayı gerekir/),
    ).toBeNull();
  });
});

describe('onay bandı (G-012)', () => {
  beforeEach(() => localStorage.clear());

  it('conflictSlots varken kırmızı bant ve onay isteyen dersler görünür', () => {
    render(mode({ ...sched(0), conflictSlots: [{ day: 0, hour: 9, courses: ['AA 101', 'BB 101'] }] }));
    const band = screen.getByRole('alert');
    expect(band).toHaveClass('note-conflict');
    expect(band).toHaveTextContent('Bu program danışman onayı gerektirir.');
    expect(band).toHaveTextContent('Onay isteyen dersler: AA 101, BB 101');
  });

  it('çakışma yoksa bant yok', () => {
    render(mode(sched(0)));
    expect(screen.queryByText(/danışman onayı gerektirir/)).toBeNull();
  });
});

describe('kayıt ilerlemesi', () => {
  beforeEach(() => localStorage.clear());

  it('işaretler sayılır ve sayfa kapanıp açılınca (sekme kapansa da) kalır; sıfırlanabilir', async () => {
    const first = render(mode(sched(0)));
    expect(screen.getByText('Kayıt ilerlemesi: 0 / 2 ders')).toBeInTheDocument();
    await userEvent.click(box('AA 101'));
    expect(screen.getByText('Kayıt ilerlemesi: 1 / 2 ders')).toBeInTheDocument();
    first.unmount();
    render(mode(sched(0)));
    expect(box('AA 101')).toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'İşaretleri sıfırla' }));
    expect(box('AA 101')).not.toBeChecked();
  });

  it('bir section dolup yedeğe geçilince diğer derslerin işaretleri silinmez; değişen ders uyarılır', async () => {
    const view = render(mode(sched(0)));
    await userEvent.click(box('AA 101'));
    await userEvent.click(box('BB 101'));
    view.rerender(mode(sched(1))); // AA 101: 01 → 02
    expect(box('BB 101')).toBeChecked();
    expect(box('AA 101')).toBeChecked();
    const row = screen.getByRole('listitem', { name: 'AA 101' });
    expect(within(row).getByText(/SIS'te 01 ile işaretledin; bu programda 02/)).toBeInTheDocument();
    expect(screen.getByText('Kayıt ilerlemesi: 2 / 2 ders')).toBeInTheDocument();
  });

  it('dönemler birbirine karışmaz', async () => {
    const view = render(mode(sched(0), '2026-2'));
    await userEvent.click(box('AA 101'));
    view.rerender(mode(sched(0), '2027-1'));
    expect(box('AA 101')).not.toBeChecked();
  });

  it('tarayıcı depolaması kapalıysa da çalışır (yalnız kalıcı olmaz)', async () => {
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('kapalı');
    });
    render(mode(sched(0)));
    await userEvent.click(box('AA 101'));
    expect(box('AA 101')).toBeChecked();
    set.mockRestore();
  });

  it('kopyalanan listeyi alttan, paket ve seçmeli sırasıyla gruplar', async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } });
    const groupedSchedule: Schedule = {
      options: [buildOptions(C)[0]!, buildOptions(B)[0]!, buildOptions(A)[0]!],
      droppedCourses: [],
      conflictSlots: [],
      score: 0,
    };
    render(
      <RegistrationMode
        schedule={groupedSchedule}
        schedules={[groupedSchedule]}
        courses={[A, B, C]}
        termId="2026-2"
        termLabel="Bahar"
        shareUrl="https://x"
        onClose={() => {}}
        retakes={new Set(['BB 101'])}
        electives={new Set(['AA 101'])}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Tümünü kopyala' }));

    expect(write).toHaveBeenCalledWith(
      '1. Alttan\nBB 101 — 01\n\n2. Paket\nCC 101 — 01\n\n3. Seçmeli\nAA 101 — 01',
    );
    write.mockRestore();
  });
});

describe('kayıt modunda kopyalama', () => {
  it('ders kodu kopyalanınca görünür onay verir, ekran okuyucuya duyurur ve iki saniye sonra geri döner', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    vi.useFakeTimers();

    try {
      render(mode(sched(0)));
      const button = screen.getByRole('button', { name: 'AA 101 kodunu kopyala' });
      const label = button.querySelector('.regmode-code-label');
      expect(label).not.toBeNull();

      await act(async () => {
        fireEvent.click(button);
        await Promise.resolve();
      });

      expect(writeText).toHaveBeenCalledWith('AA 101');
      expect(label).toHaveTextContent('✓ Kopyalandı');
      expect(label).toBeVisible();
      expect(button).toHaveAccessibleName('AA 101, ✓ Kopyalandı');
      expect(screen.getByText('AA 101 kopyalandı')).toHaveAttribute('role', 'status');

      await act(async () => {
        vi.advanceTimersByTime(1999);
      });
      expect(label).toHaveTextContent('✓ Kopyalandı');

      await act(async () => {
        vi.advanceTimersByTime(1);
      });
      expect(label).toHaveTextContent('AA 101');
    } finally {
      vi.useRealTimers();
      if (originalClipboard) {
        Object.defineProperty(navigator, 'clipboard', originalClipboard);
      } else {
        Reflect.deleteProperty(navigator, 'clipboard');
      }
    }
  });
});

describe('kayıt modunda section kopyalama', () => {
  it('section düğmesi tüm kodları virgülle ayırıp panoya kopyalar', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const schedule: Schedule = {
      options: [buildOptions(CMPE351)[0]!, buildOptions(B)[0]!],
      droppedCourses: [],
      conflictSlots: [],
      score: 0,
    };
    try {
      render(mode(schedule, '2026-2', [CMPE351, B]));
      await userEvent.click(screen.getByRole('button', { name: "CMPE 351 section'larını kopyala" }));
      expect(writeText).toHaveBeenCalledWith('01, 01/0101');
      expect(screen.getByText('CMPE 351 section kodları kopyalandı')).toHaveAttribute('role', 'status');
      // Ders kodu düğmesi "✓ Kopyalandı"ya dönmez: kopyalanan şey section kodlarıydı.
      expect(screen.getByRole('button', { name: 'CMPE 351 kodunu kopyala' })).toBeInTheDocument();
    } finally {
      if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
      else Reflect.deleteProperty(navigator, 'clipboard');
    }
  });
});

describe('kayıt modunda sıradaki ders', () => {
  beforeEach(() => localStorage.clear());

  it('işaretlenmemiş ilk ders kartta; işaretleyince sıradakine geçer, hepsi bitince söyler', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(mode(sched(0)));
    const card = () => screen.getByRole('region', { name: 'Sıradaki ders' });
    expect(within(card()).getByText('AA 101')).toBeInTheDocument();

    await userEvent.click(within(card()).getByRole('button', { name: 'Kodu kopyala' }));
    expect(writeText).toHaveBeenLastCalledWith('AA 101');
    await userEvent.click(within(card()).getByRole('button', { name: "Section'ları kopyala" }));
    expect(writeText).toHaveBeenLastCalledWith('01');

    await userEvent.click(screen.getByRole('checkbox', { name: "AA 101 SIS'te eklendi" }));
    expect(within(card()).getByText('BB 101')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: "BB 101 SIS'te eklendi" }));
    expect(card()).toHaveTextContent("Hepsi SIS'te eklendi");
    expect(within(card()).queryByRole('button', { name: 'Kodu kopyala' })).toBeNull();
    expect(card()).toHaveTextContent('danışman onayını unutma');
    const mail = within(card()).getByRole('link', { name: 'Danışmana e-posta yaz' });
    expect(mail.getAttribute('href')).toMatch(/^mailto:\?subject=/);
    expect(decodeURIComponent(mail.getAttribute('href')!)).toContain('AA 101');
  });

  it('kapatınca işaretli ders sayısını özet olarak verir', async () => {
    localStorage.clear();
    const onClose = vi.fn();
    render(<RegistrationMode {...mode(sched(0)).props} onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Kapat' }));
    expect(onClose).toHaveBeenLastCalledWith(undefined);
    await userEvent.click(screen.getByRole('checkbox', { name: "AA 101 SIS'te eklendi" }));
    await userEvent.click(screen.getByRole('button', { name: 'Kapat' }));
    expect(onClose).toHaveBeenLastCalledWith("Kayıt modu: 1/2 ders SIS'te eklendi olarak işaretli.");
  });

  it('her dersin gün ve saati küçük yazıyla görünür', () => {
    render(mode(sched(1)));
    const aa = screen.getByRole('listitem', { name: 'AA 101' });
    expect(aa).toHaveTextContent('Sal 09:00–10:00');
  });

  it('link 1000 karakteri aşarsa QR okunabilirliği için not gösterir, kısa linkte göstermez', () => {
    const long = `https://x/#p=${'a'.repeat(1000)}`;
    const { unmount } = render(
      <RegistrationMode
        schedule={sched(0)}
        schedules={[sched(0)]}
        courses={[A, B]}
        termId="2026-2"
        termLabel="Bahar"
        shareUrl={long}
        onClose={() => {}}
      />,
    );
    expect(screen.getByText(/Link uzun; QR kodu okunmayabilir/)).toBeInTheDocument();
    unmount();
    render(mode(sched(0)));
    expect(screen.queryByText(/Link uzun/)).toBeNull();
  });

  it('yazı boyutu 3 kademe; sınıf değişir ve yeniden açınca hatırlanır', async () => {
    const { unmount } = render(mode(sched(0)));
    const dialog = () => screen.getByRole('dialog', { name: 'Kayıt günü' });
    const smaller = () => screen.getByRole('button', { name: 'A− yazıyı küçült' });
    const bigger = () => screen.getByRole('button', { name: 'A+ yazıyı büyüt' });
    expect(dialog()).toHaveClass('regmode-text-0');
    expect(smaller()).toBeDisabled();
    await userEvent.click(bigger());
    await userEvent.click(bigger());
    expect(dialog()).toHaveClass('regmode-text-2');
    expect(bigger()).toBeDisabled();
    unmount();
    render(mode(sched(0)));
    expect(dialog()).toHaveClass('regmode-text-2');
    await userEvent.click(smaller());
    expect(dialog()).toHaveClass('regmode-text-1');
  });

  it('son kontrol listesi ✓/⚠ ile ve ekran okuyucu için Tamam/Dikkat ile gösterilir', () => {
    render(
      <RegistrationMode
        schedule={sched(0)}
        schedules={[sched(0)]}
        courses={[A, B]}
        termId="2026-2"
        termLabel="Bahar"
        shareUrl="https://x"
        onClose={() => {}}
        checks={[
          { ok: true, text: 'Çakışma yok' },
          { ok: false, text: 'Programa sığmayan: CC 103' },
        ]}
      />,
    );
    const list = screen.getByRole('region', { name: 'Son kontrol' });
    expect(list).toHaveTextContent('✓Tamam: Çakışma yok');
    expect(list).toHaveTextContent('⚠Dikkat: Programa sığmayan: CC 103');
  });
});

describe('QR yanında linki kopyala (G-018)', () => {
  beforeEach(() => localStorage.clear());

  it('paylaşım linkini panoya kopyalar', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(mode(sched(0)));
    await userEvent.click(screen.getByRole('button', { name: 'Linki kopyala' }));
    expect(writeText).toHaveBeenCalledWith('https://x');
    expect(await screen.findByRole('button', { name: '✓ Link kopyalandı' })).toBeInTheDocument();
  });
});

describe('çevrim dışı notu (G-019)', () => {
  beforeEach(() => localStorage.clear());

  it('offline olayında not çıkar, online olayında kalkar', () => {
    render(mode(sched(0)));
    expect(screen.queryByText(/İnternet yok/)).toBeNull();
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByText('İnternet yok; liste yine de kullanılabilir.')).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    expect(screen.queryByText(/İnternet yok/)).toBeNull();
  });
  it('QR yanında linkte ne olduğu yazar (K-079)', () => {
    render(mode(sched(0)));
    expect(screen.getByTestId('qr-summary')).toHaveTextContent('Ders durumun ve kişisel bilgin yok');
  });
  it('SIS hata türlerine göre yol gösterir (K-003)', () => {
    render(mode(sched(0)));
    const box = screen.getByTestId('sis-errors');
    for (const t of ['Section dolu', 'Kota / kontenjan', 'Ön koşul', 'Zaman çakışması'])
      expect(within(box).getByText(t)).toBeInTheDocument();
  });
});

describe('yedek zinciri (K-004)', () => {
  it('birden çok yedek varsa 1., 2., 3. diye sıralar, en fazla üç', () => {
    const D = mk('DD 101', [
      ['01', 0, 9],
      ['02', 1, 9],
      ['03', 2, 10],
      ['04', 3, 10],
      ['05', 0, 11],
    ]);
    const all = buildOptions(D).map((o, i) => ({
      options: [o],
      droppedCourses: [],
      conflictSlots: [],
      score: i,
    }));
    render(
      <RegistrationMode
        schedule={all[0]!}
        schedules={all}
        courses={[D]}
        termId="t"
        termLabel="Bahar"
        shareUrl="https://x"
        onClose={() => {}}
      />,
    );
    const row = screen.getByRole('listitem', { name: 'DD 101' });
    expect(row).toHaveTextContent('Dolarsa: 1. 02 · 2. 03 · 3. 04');
  });
});
