import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithTheme as render } from '@/test/render';
import userEvent from '@testing-library/user-event';
import { SegmentedControl } from './SegmentedControl';

function Harness() {
  const [value, setValue] = useState<'kg' | 'lb'>('kg');
  return (
    <SegmentedControl
      ariaLabel="Weight unit"
      options={[
        { value: 'kg', label: 'kg', ariaLabel: 'Kilograms' },
        { value: 'lb', label: 'lb', ariaLabel: 'Pounds' },
      ]}
      value={value}
      onChange={setValue}
    />
  );
}

describe('SegmentedControl', () => {
  it('is an accessible radio group that changes on click', async () => {
    render(<Harness />);
    expect(screen.getByRole('radiogroup', { name: 'Weight unit' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Kilograms' })).toBeChecked();

    await userEvent.click(screen.getByRole('radio', { name: 'Pounds' }));

    expect(screen.getByRole('radio', { name: 'Pounds' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Kilograms' })).not.toBeChecked();
  });

  it('supports arrow keys', async () => {
    render(<Harness />);
    screen.getByRole('radio', { name: 'Kilograms' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Pounds' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Pounds' })).toHaveFocus();
  });
});
