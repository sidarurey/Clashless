// Faz 2 küçük bulguları — arayüz (M1, M8, M9, M12).
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Term } from '../data/schema.ts';
import { compute } from '../solver/compute.ts';
import { buildOptions } from '../solver/options.ts';
import { DEFAULT_PREFS } from '../solver/solve.ts';
import { CMPE351, course, sec } from '../test-data/courses.ts';
import { Cart } from './Cart.tsx';
import { MyStatus } from './MyStatus.tsx';
import { WeeklyGrid } from './WeeklyGrid.tsx';

describe('M1 — süre dolunca açıklama üretilmez', () => {
  it('timedOut sonuçta diagnose çalışmaz', () => {
    const X = course('X 101', [sec('X 101', '01', [[1, [10]]])]);
    const out = compute({
      courses: [X],
      cart: [{ courseCode: 'X 101', required: true, allowCrossLab: false }],
      prefs: DEFAULT_PREFS,
      timeBudgetMs: 0,
    });
    expect(out.result.timedOut).toBe(true);
    expect(out.diagnosis).toBeUndefined();
  });
});

describe('M8 — erişilebilirlik', () => {
  it('çakışan hücrede ekran okuyucu için "çakışma" metni var', () => {
    const opt = buildOptions(CMPE351).find((o) => o.sectionIds[0] === 'CMPE 351.02')!;
    render(
      <WeeklyGrid
        options={[opt]}
        courses={[CMPE351]}
        conflictSlots={[{ day: 4, hour: 9, courses: ['CMPE 351', 'X'] }]}
      />,
    );
    expect(within(screen.getByTestId('cell-4-9')).getByText('çakışma')).toHaveClass('sr-only');
  });

  it('zorunlu/isteğe bağlı düğmesi aria-pressed taşır', () => {
    render(
      <Cart
        items={[{ courseCode: 'CMPE 351', required: true, allowCrossLab: false }]}
        courses={[CMPE351]}
        chosen={[]}
        onRemove={() => {}}
        onToggleRequired={() => {}}
        onCrossLab={() => {}}
        onPin={() => {}}
        onExclude={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: 'Zorunlu' })).toHaveAttribute('aria-pressed', 'true');
  });
});

const term: Term = {
  id: '2026-2',
  label: 'Bahar',
  updatedAt: '2026-12-04',
  courses: [
    {
      ...course('CMPE 305', [sec('CMPE 305', '01', [[0, [9]]])]),
      difficulty: { overall: 6.1, components: [], workloadScore: 5, tags: [] },
    },
  ],
  electiveLists: [{ name: 'CMPE Bölüm Listesi', codes: ['CMPE 305'] }],
};
const text = '1. YIL / GÜZ\nAA 101\t5\t2025/Güz\tAA 101\tB\t\t\nCMPE Bölüm Listesi\t5\t\t\t\t\t\n';

describe('M9/M12 — Ders durumum paneli', () => {
  it('yapıştırma kutusu tarayıcı otomatik doldurmasını kapatır', () => {
    render(
      <MyStatus
        term={term}
        text=""
        remember={false}
        inCart={new Set()}
        onLoad={() => {}}
        onClear={() => {}}
        onAdd={() => {}}
      />,
    );
    expect(screen.getByLabelText(/Mevcut Müfredat/)).toHaveAttribute('autocomplete', 'off');
  });

  it('seçmeli önerisinde zorluk puanı görünür', () => {
    render(
      <MyStatus
        term={term}
        text={text}
        remember={false}
        inCart={new Set()}
        onLoad={() => {}}
        onClear={() => {}}
        onAdd={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: /^CMPE 305 ekle, zorluk 6\.1\/10$/ })).toHaveTextContent('6.1');
  });

  it('"Verilerimi sil" sonrası "hatırla" kutusu sıfırlanır', async () => {
    const { rerender } = render(
      <MyStatus
        term={term}
        text=""
        remember={false}
        inCart={new Set()}
        onLoad={() => {}}
        onClear={() => {}}
        onAdd={() => {}}
      />,
    );
    await userEvent.click(screen.getByText('Ders durumumu ekle (isteğe bağlı)'));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Bu cihazda hatırla' }));
    rerender(
      <MyStatus
        term={term}
        text={text}
        remember={true}
        inCart={new Set()}
        onLoad={() => {}}
        onClear={() => {}}
        onAdd={() => {}}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Verilerimi sil' }));
    rerender(
      <MyStatus
        term={term}
        text=""
        remember={false}
        inCart={new Set()}
        onLoad={() => {}}
        onClear={() => {}}
        onAdd={() => {}}
      />,
    );
    await userEvent.click(screen.getByText('Ders durumumu ekle (isteğe bağlı)'));
    expect(screen.getByRole('checkbox', { name: 'Bu cihazda hatırla' })).not.toBeChecked();
  });
});

describe('faz 3 I2 — öneri düğmelerinde ön koşul uyarısı', () => {
  it('ön koşulu eksik önerilen ders ⚠ ve açıklamayla işaretlenir', () => {
    render(
      <MyStatus
        term={term}
        text={text}
        remember={false}
        inCart={new Set()}
        onLoad={() => {}}
        onClear={() => {}}
        onAdd={() => {}}
        warnFor={(c) => (c === 'CMPE 305' ? 'Ön koşul CMPE 101 ders durumunda görünmüyor' : null)}
      />,
    );
    const btn = screen.getByRole('button', {
      name: /^CMPE 305 ekle, .*Ön koşul CMPE 101 ders durumunda görünmüyor$/,
    });
    expect(btn).toHaveTextContent('⚠');
  });
});
