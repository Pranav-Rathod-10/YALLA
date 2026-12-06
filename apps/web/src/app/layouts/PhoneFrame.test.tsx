import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, it } from 'vitest';

import { PhoneFrame } from './PhoneFrame';

it('wraps page content in a phone-width column', () => {
  const router = createMemoryRouter([
    { element: <PhoneFrame />, children: [{ path: '/', element: <p>inside</p> }] },
  ]);
  render(<RouterProvider router={router} />);
  const frame = screen.getByTestId('phone-frame');
  expect(frame).toContainElement(screen.getByText('inside'));
  expect(frame.className).toContain('max-w-[480px]');
});
