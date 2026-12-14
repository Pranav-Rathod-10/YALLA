import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@clerk/react', () => ({
  SignIn: (props: { path: string; routing: string }) => (
    <div data-testid="sign-in" data-path={props.path} data-routing={props.routing} />
  ),
  SignUp: (props: { path: string; routing: string }) => (
    <div data-testid="sign-up" data-path={props.path} data-routing={props.routing} />
  ),
}));

import { SignInPage } from './SignInPage';
import { SignUpPage } from './SignUpPage';

it('sign-in page shows the brand and the Clerk sign-in form on its own path', () => {
  render(<SignInPage />);
  expect(screen.getByText('Yalla')).toBeInTheDocument();
  const form = screen.getByTestId('sign-in');
  expect(form).toHaveAttribute('data-path', '/sign-in');
  expect(form).toHaveAttribute('data-routing', 'path');
});

it('sign-up page shows the Clerk sign-up form on its own path', () => {
  render(<SignUpPage />);
  expect(screen.getByTestId('sign-up')).toHaveAttribute('data-path', '/sign-up');
});
