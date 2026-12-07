import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_PREFS } from '../solver/solve.ts';
import { plansToFile } from '../state/planFile.ts';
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

  it('ad sınırları: en fazla 40 karakter, boşluk kırpılır, Türkçe ve emoji kalır (G-161)', async () => {
    const onSave = vi.fn();
    render(<Plans plans={[]} canSave onSave={onSave} onLoad={() => {}} onDelete={() => {}} />);
    const input = screen.getByLabelText('Plan adı');
    const save = screen.getByRole('button', { name: 'Planı kaydet' });
    await userEvent.type(input, '   ');
    expect(save).toBeDisabled();
    await userEvent.clear(input);
    await userEvent.type(input, 'x'.repeat(60));
    expect((input as HTMLInputElement).value).toHaveLength(40);
    await userEvent.clear(input);
    await userEvent.type(input, '  Güz İşçi Şubesi 🎓  ');
    await userEvent.click(save);
    expect(onSave).toHaveBeenCalledWith('Güz İşçi Şubesi 🎓');
  });

  it('aynı ad yazılınca alana bağlı uyarı gösterir (aria-describedby)', async () => {
    render(<Plans plans={plans} canSave onSave={() => {}} onLoad={() => {}} onDelete={() => {}} />);
    const input = screen.getByLabelText('Plan adı');
    expect(input).not.toHaveAttribute('aria-describedby');
    await userEvent.type(input, 'A planı');
    expect(input).toHaveAccessibleDescription('Bu adla bir plan var; kaydedersen üzerine yazılır.');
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

describe('Plans — dosya', () => {
  const plan = {
    name: 'A planı',
    termId: '2026-2',
    cart: [{ courseCode: 'AA 101', required: true, allowCrossLab: false }],
    prefs: DEFAULT_PREFS,
    savedAt: '2026-12-05',
  };
  const noop = () => {};

  it('planları dosyaya kaydeder', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() });
    render(<Plans plans={[plan]} canSave onSave={noop} onLoad={noop} onDelete={noop} onImport={noop} />);
    await userEvent.click(screen.getByRole('button', { name: 'Planları dosyaya kaydet' }));
    expect(click).toHaveBeenCalled();
    click.mockRestore();
  });

  it('dosyadan planları yükler; Clashless dosyası değilse uyarır', async () => {
    const onImport = vi.fn();
    render(
      <Plans plans={[]} canSave={false} onSave={noop} onLoad={noop} onDelete={noop} onImport={onImport} />,
    );
    const input = screen.getByLabelText('Dosyadan plan yükle');
    await userEvent.upload(
      input,
      new File([plansToFile([plan])], 'planlar.json', { type: 'application/json' }),
    );
    await waitFor(() => expect(onImport).toHaveBeenCalledWith([plan]));

    await userEvent.upload(input, new File(['bozuk'], 'x.json', { type: 'application/json' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Bu dosya bir Clashless plan dosyası değil.');
    expect(onImport).toHaveBeenCalledTimes(1);
  });
});
