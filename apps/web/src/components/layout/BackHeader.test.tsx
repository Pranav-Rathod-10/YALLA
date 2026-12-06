import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, it } from 'vitest';

import { BackHeader } from './BackHeader';

it('shows the title and goes back when the arrow is tapped', async () => {
  const router = createMemoryRouter(
    [
      { path: '/', element: <p>previous screen</p> },
      { path: '/next', element: <BackHeader title="Post a Trip" right={<span>extra</span>} /> },
    ],
    { initialEntries: ['/', '/next'], initialIndex: 1 },
  );
  render(<RouterProvider router={router} />);

  expect(screen.getByRole('heading', { name: 'Post a Trip' })).toBeInTheDocument();
  expect(screen.getByText('extra')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(await screen.findByText('previous screen')).toBeInTheDocument();
});
