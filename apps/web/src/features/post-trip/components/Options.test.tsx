import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';

import { JoiningField } from './JoiningField';
import { OptionsCards } from './OptionsCards';

function Joining() {
  const [v, setV] = useState<'approval' | 'instant'>('approval');
  return <JoiningField value={v} onChange={setV} />;
}

it('defaults to host approval with its helper text', () => {
  render(<Joining />);
  expect(screen.getByRole('radio', { name: 'Host approval' })).toBeChecked();
  expect(
    screen.getByText('Travellers send a request. You review and accept or decline each one.'),
  ).toBeInTheDocument();
});

it('changes the helper text when Instant join is chosen', async () => {
  render(<Joining />);
  await userEvent.click(screen.getByRole('radio', { name: 'Instant join' }));
  expect(
    screen.getByText('Anyone can join straight away until all seats are filled.'),
  ).toBeInTheDocument();
  expect(screen.queryByText(/Travellers send a request/)).not.toBeInTheDocument();
});

function Options() {
  const [f, setF] = useState(false);
  const [s, setS] = useState(true);
  return <OptionsCards femalesOnly={f} shareCost={s} onFemalesOnly={setF} onShareCost={setS} />;
}

it('has Females only off and Share cost on by default', () => {
  render(<Options />);
  expect(screen.getByRole('switch', { name: 'Females only' })).not.toBeChecked();
  expect(screen.getByRole('switch', { name: 'Share cost' })).toBeChecked();
});

it('toggles each switch on its own', async () => {
  render(<Options />);
  await userEvent.click(screen.getByRole('switch', { name: 'Females only' }));
  await userEvent.click(screen.getByRole('switch', { name: 'Share cost' }));
  expect(screen.getByRole('switch', { name: 'Females only' })).toBeChecked();
  expect(screen.getByRole('switch', { name: 'Share cost' })).not.toBeChecked();
});

it('explains both switches', () => {
  render(<Options />);
  expect(screen.getByText(/Only women can request to join/)).toBeInTheDocument();
  expect(screen.getByText(/split equally among travellers/)).toBeInTheDocument();
});
