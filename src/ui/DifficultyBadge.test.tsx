import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DIFFICULTY_NOTE, DifficultyBadge } from './DifficultyBadge.tsx';

const d = {
  overall: 6.1,
  workloadScore: 5.5,
  tags: ['Proje ağırlıklı'],
  components: [
    { type: 'Proje', score: 7, reason: 'Dönem boyu proje.', percent: 50 },
    { type: 'Ara Sınav', score: 5, reason: 'ER ve SQL.', percent: 25 },
    { type: 'Dönem Sonu Sınavı', score: 6, reason: 'Normal formlar.', percent: 25 },
  ],
};

describe('DifficultyBadge', () => {
  it('özeti yazar', () => {
    render(<DifficultyBadge difficulty={d} />);
    expect(
      screen.getByRole('button', { name: 'Zorluk 6.1/10 · Proje 7 · Ara sınav 5 · Final 6' }),
    ).toBeInTheDocument();
  });

  it('tıklanınca gerekçeleri ve uyarıyı gösterir', async () => {
    render(<DifficultyBadge difficulty={d} />);
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByText('Dönem boyu proje.')).toBeInTheDocument();
    expect(screen.getByText('Proje ağırlıklı')).toBeInTheDocument();
    expect(screen.getByText(/Clashless, dersin ECTS müfredatından tahmin etti/)).toBeInTheDocument();
    expect(screen.getAllByText(/hocayı ya da section'ı değerlendirmez/)).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Nasıl hesaplanıyor?' })).toHaveAttribute('href', '/zorluk.html');
  });

  it('veri yoksa söyler', () => {
    render(<DifficultyBadge />);
    expect(screen.getByText('Zorluk: veri yok')).toBeInTheDocument();
  });
});

describe('DifficultyBadge: kaynak notu her zaman görünür (hoca geri bildirimi)', () => {
  it('tıklamadan da "müfredattan tahmin, hoca değerlendirmesi değil" yazar', () => {
    render(<DifficultyBadge difficulty={{ ...d, source: 'mufredat-tahmini' }} />);
    expect(screen.getByText(DIFFICULTY_NOTE)).toBeVisible();
  });
  it('örnek dönemde uydurma olduğunu yazar', () => {
    render(<DifficultyBadge difficulty={{ ...d, source: 'ornek' }} />);
    expect(screen.getByText(/Örnek puan/)).toBeVisible();
  });
  it('puan tarihi verilirse notta görünür; örnek puanda görünmez (K-035)', () => {
    const { unmount } = render(<DifficultyBadge difficulty={d} date="2026-12-04" />);
    expect(screen.getByText(/Puan tarihi: 4 Aralık 2026/)).toBeInTheDocument();
    unmount();
    render(<DifficultyBadge difficulty={{ ...d, source: 'ornek' }} date="2026-12-04" />);
    expect(screen.queryByText(/Puan tarihi/)).toBeNull();
  });
});
