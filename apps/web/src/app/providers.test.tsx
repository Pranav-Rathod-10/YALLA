import { useQueryClient } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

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
