import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CMPE351 } from '../test-data/courses.ts';
import { Cart } from './Cart.tsx';

const handlers = () => ({
  onRemove: vi.fn(),
  onToggleRequired: vi.fn(),
  onCrossLab: vi.fn(),
  onPin: vi.fn(),
  onExclude: vi.fn(),
});

describe('Cart', () => {
  it('boş sepette yönlendirir', () => {
    render(<Cart items={[]} courses={[]} chosen={[]} {...handlers()} />);
    expect(screen.getByText('Almak istediğin dersleri arayıp ekle.')).toBeInTheDocument();
  });

  it('zorunluluğu değiştirir ve dersi çıkarır', async () => {
    const h = handlers();
    render(
      <Cart
        items={[{ courseCode: 'CMPE 351', required: true, allowCrossLab: false }]}
        courses={[CMPE351]}
        chosen={[]}
        {...h}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Zorunlu' }));
    expect(h.onToggleRequired).toHaveBeenCalledWith('CMPE 351');
    await userEvent.click(screen.getByRole('button', { name: 'CMPE 351 dersini çıkar' }));
    expect(h.onRemove).toHaveBeenCalledWith('CMPE 351');
  });

  it('çapraz lab izni hoca onayı uyarısıyla gelir', async () => {
    const h = handlers();
    render(
      <Cart
        items={[{ courseCode: 'CMPE 351', required: true, allowCrossLab: false }]}
        courses={[CMPE351]}
        chosen={[]}
        {...h}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: /Section'lar/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: /Başka section'ın labına izin ver/ }));
    expect(h.onCrossLab).toHaveBeenCalledWith('CMPE 351', true);
  });
});
