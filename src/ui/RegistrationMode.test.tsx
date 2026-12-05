import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildOptions } from '../solver/options.ts';
import type { Schedule } from '../solver/solve.ts';
import { CMPE351 } from '../test-data/courses.ts';
import { RegistrationMode } from './RegistrationMode.tsx';

const option = buildOptions(CMPE351)[0]!;
const schedule: Schedule = {
  options: [option],
  droppedCourses: [],
  conflictSlots: [],
  score: 0,
};

const renderMode = () =>
  render(
    <RegistrationMode
      schedule={schedule}
      schedules={[schedule]}
      courses={[CMPE351]}
      termLabel="2026 Güz"
      shareUrl="https://clashless.vercel.app/"
      onClose={() => {}}
      retakes={new Set([CMPE351.code])}
      electives={new Set()}
    />,
  );

describe('RegistrationMode', () => {
  beforeEach(() => window.sessionStorage.clear());

  it('tracks course completion in this tab session and can reset it', async () => {
    const first = renderMode();
    const checkboxName = "CMPE 351 SIS'te tamamlandı";
    const checkbox = screen.getByRole('checkbox', { name: checkboxName });

    expect(screen.getByText('Kayıt ilerlemesi: 0 / 1 ders')).toBeInTheDocument();
    expect(checkbox).not.toBeChecked();
    await userEvent.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(screen.getByText('Kayıt ilerlemesi: 1 / 1 ders')).toBeInTheDocument();
    first.unmount();

    renderMode();
    expect(screen.getByRole('checkbox', { name: checkboxName })).toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Sıfırla' }));
    expect(screen.getByRole('checkbox', { name: checkboxName })).not.toBeChecked();
  });
});
