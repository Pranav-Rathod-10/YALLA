import { EllipsisVertical } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';

export type MenuItem = { label: string; onSelect: () => void; danger?: boolean };

type Props = {
  /** Accessible name of the three-dot trigger button. */
  label: string;
  items: MenuItem[];
};

/** Three-dot popover menu (trip actions: Add to Calendar, Mute, Edit Trip Details). */
export function Menu({ label, items }: Props) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={label}
        className="flex size-11 items-center justify-center rounded-full"
      >
        <EllipsisVertical aria-hidden="true" className="size-6" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="bg-surface border-line z-50 min-w-52 rounded-[18px] border p-1.5 shadow-[0_8px_24px_rgb(0_0_0/0.16)]"
        >
          {items.map((item) => (
            <DropdownMenu.Item
              key={item.label}
              onSelect={item.onSelect}
              className={`data-[highlighted]:bg-surface-gray flex min-h-11 cursor-pointer items-center rounded-xl px-3 text-base outline-none ${item.danger ? 'text-danger' : ''}`}
            >
              {item.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
