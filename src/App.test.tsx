import { act, render, screen, waitFor } from '@testing-library/react';
import App from './App.tsx';

const track = vi.hoisted(() => vi.fn());
vi.mock('@vercel/analytics', () => ({ track }));
import { useStore } from './state/store.ts';
import { CMPE351 } from './test-data/courses.ts';

const terms = [{ id: '2026-1', label: '2026-2027 Güz', updatedAt: '2026-12-04' }];
const term = { ...terms[0], courses: [{ ...CMPE351, name: 'Veritabanı Sistemleri' }] };

function mockFetch() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({
      ok: true,
      json: async () => (url.endsWith('terms.json') ? terms : term),
    })),
  );
}

beforeEach(() => {
  useStore.getState().reset();
  window.location.hash = '';
});
afterEach(() => vi.unstubAllGlobals());

it('başlığı ve resmi-değil notunu gösterir', () => {
  mockFetch();
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Clashless' })).toBeInTheDocument();
  expect(screen.getByText(/Resmi değildir/)).toBeInTheDocument();
  expect(screen.getByText(/parola istemez, SIS'e bağlanmaz/)).toBeInTheDocument();
});

it('dönem yüklenince veri güncelleme tarihini gösterir', async () => {
  mockFetch();
  render(<App />);
  expect(await screen.findByText('Veri güncellemesi: 4 Aralık 2026')).toBeInTheDocument();
});

it('sepet boşken "Ders ekle" arama kutusuna odaklar (G-084)', async () => {
  mockFetch();
  render(<App />);
  await screen.findByTestId('empty-program');
  Element.prototype.scrollIntoView = vi.fn();
  screen.getByRole('button', { name: 'Ders ekle' }).click();
  expect(document.activeElement).toBe(screen.getByRole('searchbox'));
});

it('yakalanmamış hata nazik bir not gösterir (G-156)', async () => {
  mockFetch();
  render(<App />);
  await screen.findByText('Veri güncellemesi: 4 Aralık 2026');
  act(() => {
    window.dispatchEvent(new Event('unhandledrejection'));
  });
  expect(await screen.findByText(/Bir şey ters gitti/)).toBeInTheDocument();
});

it('eski dönem seçiliyse arşiv bandı (K-058)', async () => {
  const two = [
    { id: '2026-2', label: '2026-2027 Bahar', updatedAt: '2026-12-04' },
    { id: '2026-1', label: '2026-2027 Güz', updatedAt: '2026-12-04' },
  ];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({
      ok: true,
      json: async () => (url.endsWith('terms.json') ? two : term),
    })),
  );
  useStore.getState().setTerm('2026-1');
  render(<App />);
  expect(await screen.findByTestId('archive-band')).toHaveTextContent('Arşiv dönemi');
});

it('ilk kullanımda yapıştır / ara yolları (K-081)', async () => {
  mockFetch();
  render(<App />);
  const paths = await screen.findByTestId('start-paths');
  Element.prototype.scrollIntoView = vi.fn();
  screen.getByRole('button', { name: 'Sadece ders ara' }).click();
  expect(document.activeElement).toBe(screen.getByRole('searchbox'));
  const details = await waitFor(() => {
    const d = document.querySelector<HTMLDetailsElement>('details.mystatus');
    if (!d) throw new Error('yok');
    return d;
  });
  act(() => screen.getByRole('button', { name: 'Ders durumumu yapıştır' }).click());
  expect(details.open).toBe(true);
  expect(paths).toBeInTheDocument();
});

it('veri gelirken iskelet görünür, gelince kalkar (G-098)', async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (!url.endsWith('terms.json')) await gate;
      return { ok: true, json: async () => (url.endsWith('terms.json') ? terms : term) };
    }),
  );
  render(<App />);
  expect(await screen.findByTestId('skeleton')).toBeInTheDocument();
  release();
  await screen.findByText('Veri güncellemesi: 4 Aralık 2026');
  await waitFor(() => expect(screen.queryByTestId('skeleton')).not.toBeInTheDocument());
});

it('kayıt yaklaşırken "Kayıt gününü takvimime ekle" .ics indirir (G-010)', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const files = await import('./ui/files.ts');
  const spy = vi.spyOn(files, 'download').mockImplementation(() => {});
  const future = new Date(Date.now() + 5 * 86_400_000);
  const ymd = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const registration = {
    start: ymd(future),
    end: ymd(new Date(future.getTime() + 4 * 86_400_000)),
    startTime: '10:00',
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({
      ok: true,
      json: async () => (url.endsWith('terms.json') ? terms : { ...term, registration }),
    })),
  );
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Kayıt gününü takvimime ekle' }));
  expect(spy).toHaveBeenCalledWith(expect.any(Blob), 'clashless-kayit-gunu.ics');
  expect((spy.mock.calls[0]![0] as Blob).type).toBe('text/calendar');
  spy.mockRestore();
});

it('paylaşım linkindeki sepeti yükler', async () => {
  mockFetch();
  const { encodeState } = await import('./state/urlState.ts');
  window.location.hash =
    '#p=' +
    encodeState({
      termId: '2026-1',
      cart: [{ courseCode: 'CMPE 351', required: true, allowCrossLab: false }],
      prefs: useStore.getState().prefs,
    });
  render(<App />);
  await waitFor(() => expect(useStore.getState().cart.map((c) => c.courseCode)).toEqual(['CMPE 351']));
  expect(await screen.findByText('3 program bulundu')).toBeInTheDocument();
});

it('dolu sepet linkle ezilmeden önce sorulur; Vazgeç sepeti korur, kopyala uygular', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  mockFetch();
  const { encodeState } = await import('./state/urlState.ts');
  const link = '#p=' + encodeState({ termId: '2026-1', cart: [], prefs: useStore.getState().prefs });
  useStore.getState().setTerm('2026-1');
  useStore.getState().addCourse('CMPE 351');
  window.location.hash = link;
  const { unmount } = render(<App />);
  expect(await screen.findByText(/Bu link şu dersleri içeriyor/)).toBeInTheDocument();
  expect(screen.getByText('Bu bir arkadaşının planı.')).toBeInTheDocument();
  expect(useStore.getState().cart.map((c) => c.courseCode)).toEqual(['CMPE 351']);
  await userEvent.click(screen.getByRole('button', { name: 'Vazgeç' }));
  expect(useStore.getState().cart.map((c) => c.courseCode)).toEqual(['CMPE 351']);
  unmount();

  window.location.hash = link;
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Kendi sepetime kopyala' }));
  expect(useStore.getState().cart).toEqual([]);
});

it('paylaşım linkinde bu dönemde olmayan dersi bildirir', async () => {
  mockFetch();
  const { encodeState } = await import('./state/urlState.ts');
  window.location.hash =
    '#p=' +
    encodeState({
      termId: '2026-1',
      cart: [{ courseCode: 'YOK 999', required: true, allowCrossLab: false }],
      prefs: useStore.getState().prefs,
    });
  render(<App />);
  expect(await screen.findByText('1 ders bu dönemde bulunamadı: YOK 999')).toBeInTheDocument();
});

it('ders durumu yüklüyken geçilen ders aramada gizlenir, tekrar alınabilir etiketlenir', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const twoCourses = {
    ...term,
    courses: [
      { ...CMPE351, name: 'Veritabanı Sistemleri' },
      { ...CMPE351, code: 'CMPE 352', name: 'İleri Veritabanı', sections: [] },
    ],
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({
      ok: true,
      json: async () => (url.endsWith('terms.json') ? terms : twoCourses),
    })),
  );
  useStore
    .getState()
    .setCurriculum(
      '3. YIL / GÜZ\nCMPE 351\t6\t2026/Güz\tCMPE 351\tB\t\t\nCMPE 352\t6\t2026/Güz\tCMPE 352\tD\t\t\n',
      false,
    );
  render(<App />);
  await screen.findByText('Veri güncellemesi: 4 Aralık 2026');
  await userEvent.type(screen.getByRole('searchbox'), 'cmpe');
  expect(screen.queryByRole('button', { name: /CMPE 351/ })).toBeNull();
  expect(screen.getByRole('button', { name: /CMPE 352/ })).toHaveTextContent('Tekrar alınabilir');
});

it('program oluşunca kişisel veri içermeyen sayaç olayı gönderir (aynı sepet için bir kez)', async () => {
  mockFetch();
  track.mockClear();
  useStore.getState().replace({
    termId: '2026-1',
    cart: [{ courseCode: 'CMPE 351', required: true, allowCrossLab: false }],
    prefs: useStore.getState().prefs,
  });
  const { rerender } = render(<App />);
  expect(await screen.findByText('3 program bulundu')).toBeInTheDocument();
  rerender(<App />);
  expect(track).toHaveBeenCalledTimes(1);
  expect(track).toHaveBeenCalledWith('program_olusturuldu', { dersSayisi: 1 });
});

describe('paylaşım linki (faz 2 I1)', () => {
  const terms2 = [
    { id: '2026-2', label: '2026-2027 Bahar', updatedAt: '2026-12-04' },
    { id: '2026-1', label: '2026-2027 Güz', updatedAt: '2026-12-04' },
  ];
  const termOf = (id: string) => ({ ...term, id, label: id });
  function mockSlowTerms() {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('terms.json')) {
          await new Promise((r) => setTimeout(r, 60)); // dönem listesi dönem verisinden geç gelir
          return { ok: true, json: async () => terms2 };
        }
        const id = /data\/(.+)\.json/.exec(url)![1]!;
        return { ok: true, json: async () => termOf(id) };
      }),
    );
  }
  const link = async (termId: string, codes: string[]) => {
    const { encodeState } = await import('./state/urlState.ts');
    return (
      '#p=' +
      encodeState({
        termId,
        cart: codes.map((courseCode) => ({ courseCode, required: true, allowCrossLab: false })),
        prefs: useStore.getState().prefs,
      })
    );
  };

  it('kayıtlı dönem önce yüklense de linkteki dönem ve sepet uygulanır', async () => {
    mockSlowTerms();
    useStore.getState().setTerm('2026-1');
    window.location.hash = await link('2026-2', ['CMPE 351']);
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await waitFor(() => expect(useStore.getState().cart.map((c) => c.courseCode)).toEqual(['CMPE 351']));
    expect(window.location.hash).toBe('');
  });

  it('link bir kez uygulanır; döneme geri dönünce sepeti ezmez', async () => {
    mockSlowTerms();
    window.location.hash = await link('2026-2', ['CMPE 351']);
    render(<App />);
    await waitFor(() => expect(useStore.getState().cart).toHaveLength(1));
    useStore.getState().setTerm('2026-1');
    useStore.getState().setTerm('2026-2');
    await new Promise((r) => setTimeout(r, 120));
    expect(useStore.getState().cart).toEqual([]);
  });

  it('listede olmayan döneme ait linki bildirir', async () => {
    mockSlowTerms();
    window.location.hash = await link('2019-1', ['CMPE 351']);
    render(<App />);
    expect(
      await screen.findByText('Bu paylaşım linki artık listede olmayan bir döneme (2019-1) ait.'),
    ).toBeInTheDocument();
  });
});

it('M6b — kalınan ve açılan ders, dönem değişip geri gelince de zorunlu olarak sepette', async () => {
  mockFetch();
  useStore.getState().setCurriculum('1. YIL / GÜZ\nCMPE 351\t6\t2025/Güz\tCMPE 351\tF\t\t\n', false);
  render(<App />);
  await waitFor(() =>
    expect(useStore.getState().cart).toEqual([
      { courseCode: 'CMPE 351', required: true, allowCrossLab: false },
    ]),
  );
  const { act } = await import('@testing-library/react');
  act(() => useStore.getState().setCourseRequired('CMPE 351', false));
  act(() => useStore.getState().setTerm('2099-1'));
  await new Promise((r) => setTimeout(r, 30));
  act(() => useStore.getState().setTerm('2026-1'));
  await waitFor(() =>
    expect(useStore.getState().cart.find((c) => c.courseCode === 'CMPE 351')?.required).toBe(true),
  );
});

it('motto: "Bilgi\'nin dersleri, senin programın."', () => {
  mockFetch();
  render(<App />);
  expect(screen.getByText("Bilgi'nin dersleri, senin programın.")).toBeInTheDocument();
});

it('faz 3 I2 — sepette ön koşul uyarısı eksik parçayı adıyla söyler (veride hazır ifadeyle)', async () => {
  const t = {
    ...term,
    courses: [{ ...CMPE351, name: 'Veritabanı', prereq: { type: 'course' as const, code: 'CMPE 101' } }],
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({ ok: true, json: async () => (url.endsWith('terms.json') ? terms : t) })),
  );
  useStore.getState().setCurriculum('1. YIL / GÜZ\nMATH 101\t6\t2025/Güz\tMATH 101\tB\t\t\n', false);
  useStore.getState().replace({
    termId: '2026-1',
    cart: [{ courseCode: 'CMPE 351', required: true, allowCrossLab: false }],
    prefs: useStore.getState().prefs,
  });
  render(<App />);
  expect(await screen.findByText('Ön koşul CMPE 101 ders durumunda görünmüyor')).toBeInTheDocument();
});

it('faz 3 I4 — kaldırılan alttan ders sayfa yenilenince geri gelmez', async () => {
  mockFetch();
  useStore.getState().setCurriculum('1. YIL / GÜZ\nCMPE 351\t6\t2025/Güz\tCMPE 351\tF\t\t\n', false);
  const first = render(<App />);
  await waitFor(() => expect(useStore.getState().cart.map((c) => c.courseCode)).toEqual(['CMPE 351']));
  const { act } = await import('@testing-library/react');
  act(() => useStore.getState().removeCourse('CMPE 351'));
  first.unmount();
  render(<App />); // yenileme
  await screen.findByText('Veri güncellemesi: 4 Aralık 2026');
  await new Promise((r) => setTimeout(r, 50));
  expect(useStore.getState().cart).toEqual([]);
});

it('faz 3 M16 — açık sekmeye yapıştırılan paylaşım linki de uygulanır', async () => {
  mockFetch();
  render(<App />);
  await screen.findByText('Veri güncellemesi: 4 Aralık 2026');
  const { encodeState } = await import('./state/urlState.ts');
  const { act } = await import('@testing-library/react');
  act(() => {
    window.location.hash =
      '#p=' +
      encodeState({
        termId: '2026-1',
        cart: [{ courseCode: 'CMPE 351', required: true, allowCrossLab: false }],
        prefs: useStore.getState().prefs,
      });
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
  await waitFor(() => expect(useStore.getState().cart.map((c) => c.courseCode)).toEqual(['CMPE 351']));
});

it('boş sepette 3 adımlık kısa yol tarifi', async () => {
  mockFetch();
  render(<App />);
  expect(await screen.findByText(/Ders durumunu yapıştır/)).toBeInTheDocument();
  expect(screen.getByText(/Önerilenleri ekle/)).toBeInTheDocument();
  expect(screen.getByText(/Tercihlerini seç/)).toBeInTheDocument();
});
