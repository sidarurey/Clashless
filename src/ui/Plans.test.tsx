import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Plans } from './Plans.tsx';

describe('Plans', () => {
  const plans = [{ name: 'A planı', termId: '2026-2', cart: [], prefs: {} as never, savedAt: '2026-12-05' }];

  it('adla kaydeder', async () => {
    const onSave = vi.fn();
    render(<Plans plans={[]} canSave onSave={onSave} onLoad={() => {}} onDelete={() => {}} />);
    await userEvent.type(screen.getByLabelText('Plan adı'), 'B planı');
    await userEvent.click(screen.getByRole('button', { name: 'Planı kaydet' }));
    expect(onSave).toHaveBeenCalledWith('B planı');
  });

  it('kayıtlı planı yükler ve siler', async () => {
    const onLoad = vi.fn();
    const onDelete = vi.fn();
    render(<Plans plans={plans} canSave onSave={() => {}} onLoad={onLoad} onDelete={onDelete} />);
    await userEvent.click(screen.getByRole('button', { name: 'A planı' }));
    expect(onLoad).toHaveBeenCalledWith('A planı');
    await userEvent.click(screen.getByRole('button', { name: 'A planı planını sil' }));
    expect(onDelete).toHaveBeenCalledWith('A planı');
  });
});
