import { render, screen, waitFor } from '@testing-library/react';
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
});

it('dönem yüklenince veri güncelleme tarihini gösterir', async () => {
  mockFetch();
  render(<App />);
  expect(await screen.findByText('Veri güncellemesi: 4 Aralık 2026')).toBeInTheDocument();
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
