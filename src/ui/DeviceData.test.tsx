// Cihazdaki verilerim: ne saklandığı görünür, her biri ayrı silinir.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DeviceData } from './DeviceData.tsx';

describe('DeviceData', () => {
  beforeEach(() => localStorage.clear());
  const props = {
    planCount: 2,
    favoriteCount: 3,
    rememberedStatus: true,
    onClearPlans: vi.fn(),
    onClearFavorites: vi.fn(),
    onClearStatus: vi.fn(),
  };

  it('saklananları sayısıyla listeler ve tek tek siler', async () => {
    localStorage.setItem('clashless:kayit:2026-2', '{"AA 101":["AA 101.01"]}');
    render(<DeviceData {...props} />);
    await userEvent.click(screen.getByText('Cihazdaki verilerim'));
    expect(screen.getByText('Kayıtlı planlar: 2')).toBeInTheDocument();
    expect(screen.getByText('Favori programlar: 3')).toBeInTheDocument();
    expect(screen.getByText('Kayıt günü işaretleri: 1 dönem')).toBeInTheDocument();
    expect(screen.getByText('Hatırlanan ders durumu: var')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Kayıtlı planları sil' }));
    expect(props.onClearPlans).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Favori programları sil' }));
    expect(props.onClearFavorites).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Hatırlanan ders durumunu sil' }));
    expect(props.onClearStatus).toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Kayıt günü işaretlerini sil' }));
    expect(localStorage.getItem('clashless:kayit:2026-2')).toBeNull();
    expect(localStorage.getItem('clashless:yazi')).toBeNull();
    expect(screen.getByText('Kayıt günü işaretleri: yok')).toBeInTheDocument();
  });

  it('boş olanın silme düğmesi yok', async () => {
    render(<DeviceData {...props} planCount={0} favoriteCount={0} rememberedStatus={false} />);
    await userEvent.click(screen.getByText('Cihazdaki verilerim'));
    expect(screen.getByText('Kayıtlı planlar: yok')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sil$/ })).toBeNull();
  });

  it('geri alma bildirimi panelde de görünür', async () => {
    const onUndo = vi.fn();
    render(<DeviceData {...props} undoLabel="Kayıtlı planlar silindi." onUndo={onUndo} />);
    await userEvent.click(screen.getByText('Cihazdaki verilerim'));
    expect(screen.getByText('Kayıtlı planlar silindi.', { exact: false })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Geri al' }));
    expect(onUndo).toHaveBeenCalled();
  });

  it('Tümünü temizle önce onay ister; Vazgeç hiçbir şey silmez, onaylayınca hepsi silinir', async () => {
    localStorage.setItem('clashless:kayit:2026-2', '{}');
    localStorage.setItem('clashless:yazi', '2');
    const onClearAll = vi.fn();
    render(<DeviceData {...props} onClearAll={onClearAll} />);
    await userEvent.click(screen.getByText('Cihazdaki verilerim'));
    await userEvent.click(screen.getByRole('button', { name: 'Tümünü temizle' }));
    expect(screen.getByText(/Bu cihazdaki bütün Clashless verileri silinecek/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Vazgeç' }));
    expect(onClearAll).not.toHaveBeenCalled();
    expect(localStorage.getItem('clashless:kayit:2026-2')).toBe('{}');

    await userEvent.click(screen.getByRole('button', { name: 'Tümünü temizle' }));
    await userEvent.click(screen.getByRole('button', { name: 'Evet, hepsini sil' }));
    expect(onClearAll).toHaveBeenCalled();
    expect(localStorage.getItem('clashless:kayit:2026-2')).toBeNull();
    expect(localStorage.getItem('clashless:yazi')).toBeNull();
    expect(screen.getByText('Kayıt günü işaretleri: yok')).toBeInTheDocument();
  });
});
