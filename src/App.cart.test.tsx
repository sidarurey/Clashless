import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.tsx';
import { useStore } from './state/store.ts';

const term = {
  id: '2026-2',
  label: '2026-2027 Bahar',
  updatedAt: '2026-12-05',
  courses: [
    {
      code: 'AA 101',
      name: 'Aa',
      sourceUrl: '',
      ects: 6,
      sections: [
        {
          id: 'AA 101.01',
          code: '01',
          parent: null,
          online: false,
          sessions: [{ day: 0, hours: [9], room: 'R', instructors: [] }],
        },
        {
          id: 'AA 101.02',
          code: '02',
          parent: null,
          online: false,
          sessions: [{ day: 1, hours: [9], room: 'R', instructors: [] }],
        },
      ],
    },
    {
      code: 'BB 101',
      name: 'Bb',
      sourceUrl: '',
      ects: 5,
      sections: [
        {
          id: 'BB 101.01',
          code: '01',
          parent: null,
          online: false,
          sessions: [
            { day: 0, hours: [9], room: 'R', instructors: [] },
            { day: 1, hours: [9], room: 'R', instructors: [] },
          ],
        },
        {
          id: 'BB 101.02',
          code: '02',
          parent: null,
          online: false,
          sessions: [{ day: 2, hours: [9], room: 'R', instructors: [] }],
        },
      ],
    },
  ],
};

beforeEach(() => {
  useStore.getState().reset();
  vi.spyOn(globalThis, 'fetch').mockImplementation(
    async (url) =>
      new Response(
        JSON.stringify(
          String(url).endsWith('terms.json')
            ? [{ id: term.id, label: term.label, updatedAt: term.updatedAt }]
            : term,
        ),
      ),
  );
});

describe('App: sepet toplamı, temizle/geri al, kilit', () => {
  it('AKTS toplamını gösterir; temizlenen sepet geri alınır', async () => {
    render(<App />);
    // Dönem seçilip verisi gelmeden eklenen ders, dönem seçimi sepeti boşaltacağı için kaybolur: önce yüklenmeyi bekle.
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await screen.findByText(/Ders durumunu yapıştır/, undefined, { timeout: 5000 });
    act(() => {
      useStore.getState().addCourse('AA 101');
      useStore.getState().addCourse('BB 101');
    });
    expect(await screen.findByText(/2 ders · 11 AKTS/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sepeti temizle' }));
    expect(useStore.getState().cart).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Geri al' }));
    expect(useStore.getState().cart.map((c) => c.courseCode)).toEqual(['AA 101', 'BB 101']);
  });

  it("Bu programı kilitle section'ları sabitler; Kilidi aç kaldırır", async () => {
    render(<App />);
    // Dönem seçilip verisi gelmeden eklenen ders, dönem seçimi sepeti boşaltacağı için kaybolur: önce yüklenmeyi bekle.
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await screen.findByText(/Ders durumunu yapıştır/, undefined, { timeout: 5000 });
    act(() => {
      useStore.getState().addCourse('AA 101');
      useStore.getState().addCourse('BB 101');
    });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Bu programı kilitle' }, { timeout: 5000 }),
    );
    await waitFor(() =>
      expect(useStore.getState().cart.find((c) => c.courseCode === 'BB 101')?.pinnedSectionIds).toEqual([
        'BB 101.02',
      ]),
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Kilidi aç' }));
    expect(useStore.getState().cart.every((c) => (c.pinnedSectionIds ?? []).length === 0)).toBe(true);
  });

  it('paylaşım: linkte ne olduğu yazar; tercihler isteğe bağlı (K-072, K-091)', async () => {
    useStore.getState().setPrefs({ lunchBreak: true });
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await screen.findByText(/Ders durumunu yapıştır/, undefined, { timeout: 5000 });
    act(() => useStore.getState().addCourse('AA 101'));
    expect(await screen.findByTestId('share-preview')).toHaveTextContent('Linkte: 1 ders ve tercihlerin.');
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await userEvent.click(screen.getByLabelText('Tercihlerimi de ekle'));
    expect(screen.getByTestId('share-preview')).toHaveTextContent('Linkte: 1 ders. Ders durumun');
    await userEvent.click(screen.getByRole('button', { name: /Paylaşım linkini kopyala|Programı paylaş/ }));
    const url = writeText.mock.calls[0]![0] as string;
    const { decodeState } = await import('./state/urlState.ts');
    const decoded = decodeState(url.split('#p=')[1]!, new Set(['AA 101']));
    expect(decoded?.state.prefs.lunchBreak).toBe(false);
  });

  it('ekle-bırak modu: kayıtlı işaretli dersler sabitlenir, geri alınır (G-017)', async () => {
    localStorage.setItem('clashless:kayit:2026-2', JSON.stringify({ 'AA 101': ['AA 101.02'] }));
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await screen.findByText(/Ders durumunu yapıştır/, undefined, { timeout: 5000 });
    act(() => useStore.getState().addCourse('BB 101'));
    expect(await screen.findByTestId('add-drop-mode')).toHaveTextContent(
      "SIS'te 1 dersi kayıtlı işaretledin",
    );
    await userEvent.click(screen.getByRole('button', { name: 'Ekle-bırak modunu aç' }));
    const aa = useStore.getState().cart.find((i) => i.courseCode === 'AA 101');
    expect(aa?.pinnedSectionIds).toEqual(['AA 101.02']);
    await waitFor(() => expect(screen.queryByTestId('add-drop-mode')).toBeNull());
    await userEvent.click(screen.getByRole('button', { name: 'Geri al' }));
    expect(useStore.getState().cart.map((i) => i.courseCode)).toEqual(['BB 101']);
    localStorage.removeItem('clashless:kayit:2026-2');
  });

  it('AKTS sınırı aşılınca uyarı alana bağlanır', async () => {
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await screen.findByText(/Ders durumunu yapıştır/, undefined, { timeout: 5000 });
    act(() => {
      useStore.getState().addCourse('AA 101');
      useStore.getState().setEctsLimit(3);
    });
    const input = await screen.findByLabelText('AKTS sınırın');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(/Sepet AKTS sınırını aşıyor/);
  });

  it('sonuç değişince tek canlı bölge duyurur', async () => {
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await screen.findByText(/Ders durumunu yapıştır/, undefined, { timeout: 5000 });
    act(() => useStore.getState().addCourse('AA 101'));
    await waitFor(() =>
      expect(screen.getByTestId('result-live')).toHaveTextContent(/^Sonuç: \d+ uygun program$/),
    );
    expect(document.querySelector('.results-count')).not.toHaveAttribute('aria-live');
  });

  it('sepetteki dersin saati yeni veriyle değişince not gösterir (K-053)', async () => {
    localStorage.setItem('clashless:izler:2026-2', JSON.stringify({ 'AA 101': 'eski-iz' }));
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await screen.findByText(/Ders durumunu yapıştır/, undefined, { timeout: 5000 });
    act(() => useStore.getState().addCourse('AA 101'));
    expect(await screen.findByText(/Saati değişen dersler: AA 101\./)).toBeInTheDocument();
    localStorage.removeItem('clashless:izler:2026-2');
  });

  it('Tercihleri sıfırla varsayılana döner ve geri alınır (G-031)', async () => {
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await screen.findByText(/Ders durumunu yapıştır/, undefined, { timeout: 5000 });
    expect(screen.queryByRole('button', { name: 'Tercihleri sıfırla' })).toBeNull();
    act(() => useStore.getState().setPrefs({ fewerDays: true, freeDays: [4] }));
    await userEvent.click(await screen.findByRole('button', { name: 'Tercihleri sıfırla' }));
    expect(useStore.getState().prefs.fewerDays).toBe(false);
    expect(useStore.getState().prefs.freeDays).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Geri al' }));
    expect(useStore.getState().prefs.fewerDays).toBe(true);
    expect(useStore.getState().prefs.freeDays).toEqual([4]);
  });

  it('yalnız "en az bir boş gün" açıkken de sıfırla görünür ve kapatır', async () => {
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await screen.findByText(/Ders durumunu yapıştır/, undefined, { timeout: 5000 });
    act(() => useStore.getState().setPrefs({ anyFreeDay: true }));
    await userEvent.click(await screen.findByRole('button', { name: 'Tercihleri sıfırla' }));
    expect(useStore.getState().prefs.anyFreeDay).toBe(false);
  });

  it('kayıt modu açıkken yenileme önerisi bekler, kapanınca görünür', async () => {
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await screen.findByText(/Ders durumunu yapıştır/, undefined, { timeout: 5000 });
    act(() => useStore.getState().addCourse('AA 101'));
    await screen.findByText(/program bulundu/);
    await userEvent.click(await screen.findByRole('button', { name: 'Kayıt günü modu' }));
    await screen.findByRole('dialog', { name: 'Kayıt günü' }); // G-169: tembel yüklenir
    act(() => {
      window.dispatchEvent(new Event('clashless:update'));
    });
    expect(screen.queryByText(/yeni sürümü hazır/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Kapat' }));
    expect(await screen.findByText(/yeni sürümü hazır/)).toBeInTheDocument();
  });

  it('Section doldu deyince başka işaretli ders sabit kalır, program değişir ve geri alınır', async () => {
    localStorage.removeItem('clashless:kayit:2026-2');
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await screen.findByText(/Ders durumunu yapıştır/, undefined, { timeout: 5000 });
    act(() => {
      useStore.getState().addCourse('AA 101');
      useStore.getState().addCourse('BB 101');
    });
    await screen.findByText(/program bulundu/);
    await userEvent.click(await screen.findByRole('button', { name: 'Kayıt günü modu' }));

    const dialog = screen.getByRole('dialog', { name: 'Kayıt günü' });
    const aa = within(dialog).getByRole('listitem', { name: 'AA 101' });
    const bb = within(dialog).getByRole('listitem', { name: 'BB 101' });
    const currentSections = (row: HTMLElement) => row.querySelector('.regmode-sections')?.textContent?.trim();
    const originalAaSection = currentSections(aa);
    const originalBbSection = currentSections(bb);
    await userEvent.click(within(bb).getByRole('checkbox', { name: "BB 101 SIS'te eklendi" }));

    await userEvent.click(within(aa).getByRole('button', { name: /Section doldu/ }));

    await waitFor(() => expect(currentSections(aa)).not.toBe(originalAaSection));
    expect(currentSections(bb)).toBe(originalBbSection);
    expect(
      within(dialog).getByText(`AA 101 için ${originalAaSection} dolu sayıldı.`, { exact: false }),
    ).toBeVisible();
    expect(within(bb).getByRole('checkbox', { name: "BB 101 SIS'te eklendi" })).toBeChecked();
    expect(screen.getByRole('dialog', { name: 'Kayıt günü' })).toBeVisible();
    const savedRegistrations = JSON.parse(localStorage.getItem('clashless:kayit:2026-2') ?? '{}') as Record<
      string,
      string[]
    >;
    expect(useStore.getState().cart.find((item) => item.courseCode === 'AA 101')?.excludedSectionIds).toEqual(
      [`AA 101.${originalAaSection}`],
    );
    expect(useStore.getState().cart.find((item) => item.courseCode === 'BB 101')?.pinnedSectionIds).toEqual(
      savedRegistrations['BB 101'],
    );

    await userEvent.click(within(dialog).getByRole('button', { name: 'Geri al' }));

    await waitFor(() => expect(currentSections(aa)).toBe(originalAaSection));
    expect(currentSections(bb)).toBe(originalBbSection);
    expect(
      useStore.getState().cart.find((item) => item.courseCode === 'AA 101')?.excludedSectionIds,
    ).toBeUndefined();
    expect(
      useStore.getState().cart.find((item) => item.courseCode === 'BB 101')?.pinnedSectionIds,
    ).toBeUndefined();
  });

  it('Tümünü temizle: sepet, planlar ve favoriler silinir, dönem korunur', async () => {
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    act(() => {
      useStore.getState().addCourse('AA 101');
      useStore.getState().savePlan('A planı');
      useStore.getState().toggleFavorite('AA 101.01');
    });
    await userEvent.click(screen.getByText('Cihazdaki verilerim'));
    await userEvent.click(screen.getByRole('button', { name: 'Tümünü temizle' }));
    await userEvent.click(screen.getByRole('button', { name: 'Evet, hepsini sil' }));
    const s = useStore.getState();
    expect(s.cart).toEqual([]);
    expect(s.savedPlans).toEqual([]);
    expect(s.favorites).toEqual([]);
    expect(s.termId).toBe('2026-2');
  });

  it("bütün section'lar dışarıda bırakılıp program kalmasa da geri dönülür", async () => {
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    act(() => useStore.getState().addCourse('AA 101'));
    await screen.findByText(/program bulundu/);
    await userEvent.click(await screen.findByRole('button', { name: 'AA 101.01 dolu' }));
    await userEvent.click(await screen.findByRole('button', { name: 'AA 101.02 dolu' }));
    await waitFor(() => expect(screen.queryByText(/program bulundu/)).toBeNull());
    const bar = screen.getByRole('region', { name: 'Dışarıda bıraktığın section’lar' });
    await userEvent.click(within(bar).getByRole('button', { name: 'Hepsini geri al' }));
    expect(await screen.findByText(/program bulundu/)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Dışarıda bıraktığın section’lar' })).toBeNull();
  });
});
