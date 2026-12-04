import { render, screen } from '@testing-library/react';
import App from './App.tsx';

it('başlığı ve resmi-değil notunu gösterir', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Clashless' })).toBeInTheDocument();
  expect(screen.getByText(/Resmi değildir/)).toBeInTheDocument();
});
