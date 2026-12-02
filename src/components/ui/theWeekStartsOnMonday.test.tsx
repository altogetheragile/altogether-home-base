import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { Calendar } from './calendar';

// A UK site: the booking calendar started its weeks on Sunday (site review, 2 December 2026).
describe('the calendar', () => {
  it('starts the week on Monday', () => {
    render(<Calendar mode="single" month={new Date(2026, 11, 1)} />);
    const days = [...document.querySelectorAll('.rdp-weekday, th')].map((h) => h.getAttribute('aria-label') ?? h.textContent ?? '');
    expect(days[0]).toMatch(/^Mo/);
    expect(days[6]).toMatch(/^Su/);
  });
});
