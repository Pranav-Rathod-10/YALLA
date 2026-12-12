import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Drawer } from 'vaul';

import { cn } from '@/lib/cn';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  /** `full` starts about 60px from the top (pickers); `half` hugs its content (confirmations). */
  size?: 'full' | 'half';
  /** Dark scrim for request and concert sheets, light for pickers (spec section 4). */
  scrim?: 'light' | 'dark';
};

/** Bottom sheet with drag-to-dismiss, a close button and a 34px top radius. */
export function Sheet({
  open,
  onOpenChange,
  title,
  children,
  size = 'full',
  scrim = 'light',
}: Props) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay
          className={cn(
            'fixed inset-0 z-40',
            scrim === 'dark' ? 'bg-scrim-dark' : 'bg-scrim-light',
          )}
        />
        <Drawer.Content
          aria-describedby={undefined}
          className={cn(
            'bg-surface fixed inset-x-0 bottom-0 z-50 mx-auto flex w-full max-w-[480px] flex-col rounded-t-[34px] outline-none',
            size === 'full' ? 'top-[60px]' : 'max-h-[70dvh]',
          )}
        >
          <div className="flex items-center justify-between px-[18px] pt-5 pb-2">
            <Drawer.Title className="font-display text-[22px] font-semibold">{title}</Drawer.Title>
            <Drawer.Close
              aria-label="Close"
              className="flex size-11 items-center justify-center rounded-full"
            >
              <X aria-hidden="true" className="size-6" />
            </Drawer.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-[18px] pb-[max(env(safe-area-inset-bottom),18px)]">
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
