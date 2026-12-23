import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { mockTrips } from '@/mocks/handlers/trips';
import type { TripListItem } from '@/lib/api/types';

import { TripCard } from './TripCard';

const base = mockTrips()[0]!;

function show(patch: Partial<TripListItem> = {}) {
  const trip = { ...base, ...patch };
  render(
    <MemoryRouter>
      <TripCard trip={trip} />
    </MemoryRouter>,
  );
  return trip;
}

it('shows title, route, vehicle and cost', () => {
  const trip = show({ cost_per_person: 900, vehicle: 'Cab (SUV)' });
  expect(screen.getByRole('heading', { name: trip.title })).toBeInTheDocument();
  expect(screen.getByText(trip.from_place.name)).toBeInTheDocument();
  expect(screen.getByText(trip.to_place.name)).toBeInTheDocument();
  expect(screen.getByText('Cab (SUV)')).toBeInTheDocument();
  expect(screen.getByText('₹900 / person')).toBeInTheDocument();
});

it('links to trip details', () => {
  const trip = show();
  expect(screen.getByRole('link')).toHaveAttribute('href', `/trips/${trip.id}`);
});

it('counts the host in the going total', () => {
  show({ seats_taken: 1, passenger_seats: 3, seats_left: 2 });
  expect(screen.getByText('• 2/4 going')).toBeInTheDocument();
});

it('shows an amber badge when seats are low', () => {
  show({ seats_left: 1 });
  expect(screen.getByText('Only 1 seat')).toBeInTheDocument();
});

it('hides the badge when there are plenty of seats', () => {
  show({ seats_left: 3 });
  expect(screen.queryByText(/seat/)).not.toBeInTheDocument();
});

it('marks females only trips', () => {
  show({ females_only: true });
  expect(screen.getByText('Females only')).toBeInTheDocument();
});

it('falls back to plain text when there is no amount', () => {
  show({ cost_per_person: null });
  expect(screen.getByText('Cost shared')).toBeInTheDocument();
});

it('lets the date pill hug its text instead of stretching', () => {
  show();
  const wrapper = screen.getByTestId('date-pill');
  expect(wrapper.className).toBe('flex');
  expect(wrapper.firstElementChild?.textContent).toMatch(/ · \d+:\d\d [AP]M - /);
});

it('shows an unsaved heart that reports the new state when tapped', async () => {
  const onToggleSave = vi.fn();
  render(
    <MemoryRouter>
      <TripCard trip={{ ...base, saved: false }} onToggleSave={onToggleSave} />
    </MemoryRouter>,
  );
  const heart = screen.getByRole('button', { name: 'Save trip' });
  expect(heart).toHaveAttribute('aria-pressed', 'false');
  await userEvent.click(heart);
  expect(onToggleSave).toHaveBeenCalledWith(true);
});

it('shows a filled heart for saved trips that unsaves when tapped', async () => {
  const onToggleSave = vi.fn();
  render(
    <MemoryRouter>
      <TripCard trip={{ ...base, saved: true }} onToggleSave={onToggleSave} />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Unsave trip' }));
  expect(onToggleSave).toHaveBeenCalledWith(false);
});

it('keeps the heart outside the link so tapping it does not open the trip', () => {
  show();
  expect(screen.getByRole('link')).not.toContainElement(
    screen.getByRole('button', { name: 'Save trip' }),
  );
});

it('labels your own trips', () => {
  show({ is_host: true });
  expect(screen.getByText('You are hosting')).toBeInTheDocument();
});

it('does not label other hosts trips', () => {
  show({ is_host: false });
  expect(screen.queryByText('You are hosting')).not.toBeInTheDocument();
});

it('shows Trip full in place of the seats badge when full', () => {
  show({ status: 'full', seats_left: 0, seats_taken: 3 });
  expect(screen.getByText('Trip full')).toBeInTheDocument();
  expect(screen.queryByText(/seats? left|Only 1 seat/)).not.toBeInTheDocument();
});

it('shows an own car with its price, and a free ride as free', () => {
  show({ ride_type: 'own_car', vehicle: 'White Swift', cost_per_person: 300 });
  expect(screen.getByText('Own car · White Swift')).toBeInTheDocument();
  expect(screen.getByText('₹300 / person')).toBeInTheDocument();
  cleanup();
  show({ ride_type: 'own_car', vehicle: 'Own car', cost_per_person: 0 });
  expect(screen.getByText('Own car')).toBeInTheDocument();
  expect(screen.getByText('Free')).toBeInTheDocument();
});
