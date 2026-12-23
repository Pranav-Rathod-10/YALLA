import { QueryClientProvider } from '@tanstack/react-query';
import type { Place } from '@yalla/api-client';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { createQueryClient } from '@/app/query-client';
import { placeByName } from '@/mocks/data/places';
import { server } from '@/mocks/server';

import { CheckpointsField } from './CheckpointsField';

vi.mock('@/features/routes/RouteMap', () => ({ default: () => <div /> }));

function Harness({ start = [] }: { start?: Place[] }) {
  const [value, setValue] = useState(start);
  return (
    <QueryClientProvider client={createQueryClient()}>
      <CheckpointsField
        from={placeByName('Panjim')}
        to={placeByName('Vagator')}
        value={value}
        onChange={setValue}
      />
    </QueryClientProvider>
  );
}

it('adds and removes checkpoints and updates the ride time', async () => {
  const user = userEvent.setup();
  render(<Harness />);
  expect(await screen.findByText(/^About 1 h ·/)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Add checkpoint' }));
  await user.type(await screen.findByRole('textbox'), 'Anjuna');
  await user.click(await screen.findByRole('button', { name: /Anjuna/ }));
  expect(await screen.findByText('1. Anjuna')).toBeInTheDocument();
  expect(await screen.findByText(/^About 1 h 10 min/)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Remove Anjuna', hidden: true }));
  expect(await screen.findByText(/^About 1 h ·/)).toBeInTheDocument();
});

it('stops at five checkpoints', () => {
  const names = ['Anjuna', 'Calangute', 'Candolim', 'Margao', 'Gokarna'];
  render(<Harness start={names.map(placeByName)} />);
  expect(screen.queryByRole('button', { name: 'Add checkpoint' })).not.toBeInTheDocument();
});

it('says the trip can still be posted when there is no route', async () => {
  server.use(
    http.post('*/v1/routes/preview', () =>
      HttpResponse.json({ code: 'route_unavailable', title: 'No route' }, { status: 503 }),
    ),
  );
  render(<Harness />);
  expect(await screen.findByText(/You can still post the trip/)).toBeInTheDocument();
});
