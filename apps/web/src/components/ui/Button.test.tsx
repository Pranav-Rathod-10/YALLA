import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Button } from './Button';

it('calls onClick when pressed', async () => {
  const onClick = vi.fn();
  render(<Button onClick={onClick}>Post Trip</Button>);
  await userEvent.click(screen.getByRole('button', { name: 'Post Trip' }));
  expect(onClick).toHaveBeenCalledOnce();
});

it('does not fire when disabled', async () => {
  const onClick = vi.fn();
  render(
    <Button disabled onClick={onClick}>
      Send Request
    </Button>,
  );
  await userEvent.click(screen.getByRole('button'));
  expect(onClick).not.toHaveBeenCalled();
});

it('defaults to type=button so it never submits a form by accident', () => {
  render(<Button>Go</Button>);
  expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
});

it.each([
  ['primary', 'bg-brand'],
  ['secondary', 'border-line'],
  ['danger', 'text-danger'],
] as const)('renders the %s variant', (variant, cls) => {
  render(<Button variant={variant}>x</Button>);
  expect(screen.getByRole('button').className).toContain(cls);
});

it('can fill the container width', () => {
  render(<Button block>x</Button>);
  expect(screen.getByRole('button').className).toContain('w-full');
});
