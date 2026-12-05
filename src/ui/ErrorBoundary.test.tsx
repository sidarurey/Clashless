import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { STORAGE_KEY } from '../state/store.ts';
import { ErrorBoundary } from './ErrorBoundary.tsx';

function Boom(): never {
  throw new Error('boom');
}

describe('ErrorBoundary', () => {
  it('hata olunca beyaz ekran yerine açıklama ve sıfırlama seçeneği gösterir', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const replace = vi.fn();
    vi.stubGlobal('location', { ...window.location, replace, pathname: '/' });
    localStorage.setItem(STORAGE_KEY, '{bozuk');
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Bir şeyler ters gitti');
    await userEvent.click(screen.getByRole('button', { name: 'Kayıtlı verileri sıfırla' }));
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(replace).toHaveBeenCalledWith('/');
    vi.unstubAllGlobals();
  });

  it('hata ayrıntısını kopyalar: yalnız sürüm ve teknik mesaj', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Hata ayrıntısını kopyala' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/^Clashless \S+ · Error: boom$/));
    expect(await screen.findByText('Kopyalandı')).toBeInTheDocument();
  });
});
