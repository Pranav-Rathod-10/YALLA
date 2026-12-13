import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { expect, it } from 'vitest';

import { TripLinkPage } from './TripLinkPage';

it('opens trip details from a shared link', () => {
  render(
    <MemoryRouter initialEntries={['/t/trip-3']}>
      <Routes>
        <Route path="/t/:tripId" element={<TripLinkPage />} />
        <Route path="/trips/:tripId" element={<p>Details of trip</p>} />
      </Routes>
    </MemoryRouter>,
  );
  expect(screen.getByText('Details of trip')).toBeInTheDocument();
});
