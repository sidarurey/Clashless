import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Toast } from './Toast';

describe('Toast', () => {
  it('boşken de canlı bölge DOM’da durur', () => {
    render(<Toast message={null} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('metni ve eylemi gösterir', () => {
    const run = vi.fn();
    render(<Toast message={{ text: 'AA 101 çıkarıldı.', action: { label: 'Geri al', run } }} />);
    expect(screen.getByRole('status')).toHaveTextContent('AA 101 çıkarıldı.');
    fireEvent.click(screen.getByRole('button', { name: 'Geri al' }));
    expect(run).toHaveBeenCalledOnce();
  });

  it('eylemsiz bildirimde düğme yok', () => {
    render(<Toast message={{ text: 'Kayıt listesi kopyalandı' }} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
