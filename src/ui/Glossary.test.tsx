import { render, screen } from '@testing-library/react';
import { Glossary } from './Glossary.tsx';

describe('Glossary (K-084)', () => {
  it('section ve paket açıklamaları', () => {
    render(<Glossary />);
    expect(screen.getByText('Section')).toBeInTheDocument();
    expect(screen.getByText(/SIS'in dönemin derslerini birlikte sunduğu/)).toBeInTheDocument();
  });
});
