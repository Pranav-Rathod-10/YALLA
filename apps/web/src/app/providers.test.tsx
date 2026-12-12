import { useQueryClient } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { toast } from '@/components/ui/Toaster';

import { Providers } from './providers';

function Probe() {
  const client = useQueryClient();
  return <p>{String(client.getDefaultOptions().queries?.staleTime)}</p>;
}

it('provides a query client with app defaults', () => {
  render(
    <Providers>
      <Probe />
    </Providers>,
  );
  expect(screen.getByText('15000')).toBeInTheDocument();
});

it('mounts the toast host so any screen can show toasts', async () => {
  render(
    <Providers>
      <p>app</p>
    </Providers>,
  );
  act(() => {
    toast('Trip updated');
  });
  expect(await screen.findByText('Trip updated')).toBeInTheDocument();
});
