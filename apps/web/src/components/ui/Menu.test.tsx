import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Menu } from './Menu';

const setup = () => {
  const onCalendar = vi.fn();
  const onMute = vi.fn();
  render(
    <Menu
      label="Trip actions"
      items={[
        { label: 'Add to Calendar', onSelect: onCalendar },
        { label: 'Mute Notifications', onSelect: onMute },
      ]}
    />,
  );
  return { onCalendar, onMute };
};

it('is closed until the trigger is pressed', () => {
  setup();
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

it('lists its items when opened', async () => {
  setup();
  await userEvent.click(screen.getByRole('button', { name: 'Trip actions' }));
  expect(await screen.findAllByRole('menuitem')).toHaveLength(2);
});

it('runs the chosen action and closes', async () => {
  const { onCalendar, onMute } = setup();
  await userEvent.click(screen.getByRole('button', { name: 'Trip actions' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Add to Calendar' }));
  expect(onCalendar).toHaveBeenCalledOnce();
  expect(onMute).not.toHaveBeenCalled();
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});
