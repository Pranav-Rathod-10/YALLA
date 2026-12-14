import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { EmptyState } from './EmptyState';

it('shows the title and description', () => {
  render(
    <EmptyState
      title="No new requests"
      description="No trips match these filters. Clear a filter to see more."
    />,
  );
  expect(screen.getByText('No new requests')).toBeInTheDocument();
  expect(screen.getByText(/clear a filter/i)).toBeInTheDocument();
});

it('renders an icon and an action when given', () => {
  render(
    <EmptyState
      title="Nothing"
      icon={<svg data-testid="icon" />}
      action={<button>Retry</button>}
    />,
  );
  expect(screen.getByTestId('icon')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
});

it('omits optional parts when absent', () => {
  render(<EmptyState title="Only title" />);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
