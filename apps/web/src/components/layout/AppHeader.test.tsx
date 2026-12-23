import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';

import { AppHeader } from './AppHeader';

const renderHeader = (props = {}) =>
  render(
    <MemoryRouter>
      <AppHeader name="John Miller" city="Panjim, Goa" {...props} />
    </MemoryRouter>,
  );

it('greets the user by first name and shows the city', () => {
  renderHeader();
  expect(screen.getByText('Hey John!')).toBeInTheDocument();
  expect(screen.getByText('Panjim, Goa')).toBeInTheDocument();
});

it('shows the initial in the avatar linking to the profile', () => {
  renderHeader();
  const avatar = screen.getByRole('link', { name: 'Profile' });
  expect(avatar).toHaveTextContent('J');
  expect(avatar).toHaveAttribute('href', '/profile');
});

it('has only a bell on the right, linking to alerts', () => {
  renderHeader();
  expect(screen.getByRole('link', { name: 'Alerts' })).toHaveAttribute('href', '/alerts');
  expect(screen.getAllByRole('link')).toHaveLength(2);
});

it('omits the city line when there is no city', () => {
  renderHeader({ city: undefined });
  expect(screen.queryByText('Panjim, Goa')).not.toBeInTheDocument();
});

it('shows placeholders instead of "Hey !" while the profile loads', () => {
  renderHeader({ name: undefined });
  expect(screen.queryByText(/^Hey/)).not.toBeInTheDocument();
  expect(screen.getByRole('banner')).toHaveAttribute('aria-busy', 'true');
  expect(screen.getByRole('link', { name: 'Profile' })).toHaveTextContent('');
});

it('marks the bell when there are new alerts', () => {
  renderHeader({ unread: true });
  expect(screen.getByRole('link', { name: 'Alerts, new' })).toHaveAttribute('href', '/alerts');
});
