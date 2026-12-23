import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { WeekendCard } from './WeekendCard';
import { YallaPicks } from './YallaPicks';

it('shows the weekend getaways card', () => {
  render(<WeekendCard />);
  expect(screen.getByRole('heading', { name: /weekend getaways/i })).toBeInTheDocument();
  expect(screen.getByText('Quick trips this Sat and Sun')).toBeInTheDocument();
});

it('lists the three picks', () => {
  render(<YallaPicks />);
  expect(screen.getByRole('heading', { name: /yalla picks/i })).toBeInTheDocument();
  expect(screen.getAllByRole('listitem').map((li) => li.querySelector('p')?.textContent)).toEqual([
    'Beach hopping',
    'Falls and treks',
    'Heritage drives',
  ]);
});

it('uses the white ink token for the picks title', () => {
  render(<YallaPicks />);
  expect(screen.getByRole('heading', { name: /yalla picks/i }).className).toContain(
    'text-brand-ink',
  );
});
