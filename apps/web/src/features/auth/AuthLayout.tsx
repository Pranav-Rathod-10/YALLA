import type { ReactNode } from 'react';

import { CabIcon } from '@/components/brand/CabIcon';

/** Centered brand header above a Clerk form. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center gap-6 px-[18px] pt-[max(env(safe-area-inset-top),48px)] pb-10">
      <div className="text-brand flex flex-col items-center gap-2">
        <CabIcon className="w-20" />
        <p className="font-display text-[32px] leading-none font-bold">Yalla</p>
      </div>
      {children}
    </div>
  );
}
