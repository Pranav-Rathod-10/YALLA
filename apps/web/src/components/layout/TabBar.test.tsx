import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';

import { TabBar } from './TabBar';

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <TabBar />
    </MemoryRouter>,
  );

it('has the four tabs in order with their routes', () => {
  renderAt('/');
  const links = screen.getAllByRole('link');
  expect(links.map((l) => l.textContent)).toEqual(['Home', 'Trips', 'Requests', 'Social']);
  expect(links.map((l) => l.getAttribute('href'))).toEqual(['/', '/trips', '/requests', '/social']);
});

it('marks only the current tab active', () => {
  renderAt('/trips');
  expect(screen.getByRole('link', { name: 'Trips' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
});

it('keeps Home active only on the root path', () => {
  renderAt('/');
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
});
