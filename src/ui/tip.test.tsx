// İpucu: fareyle ya da klavyeyle gelince görünen kısa açıklama; ekran okuyucu da duyar.
import { render, screen } from '@testing-library/react';
import { tip } from './tip.ts';

describe('tip', () => {
  it('açıklamayı görsel ipucuna ve erişilebilir açıklamaya koyar', () => {
    render(
      <button type="button" {...tip('Yazıyı büyütür')}>
        A+
      </button>,
    );
    const b = screen.getByRole('button', { name: 'A+' });
    expect(b).toHaveAttribute('data-tip', 'Yazıyı büyütür');
    expect(b).toHaveAccessibleDescription('Yazıyı büyütür');
    // Tarayıcının kendi kutusu ayrıca çıkmasın
    expect(b).not.toHaveAttribute('title');
  });
});
