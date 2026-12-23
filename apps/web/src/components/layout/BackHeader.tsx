import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';

import { cn } from '@/lib/cn';

type Props = {
  title: string;
  /** Optional element on the right, e.g. an action button. */
  right?: ReactNode;
  /** Centre the title between the back button and the right slot (Alerts, spec 7.8). */
  centered?: boolean;
};

/** Top bar of stack screens: round back button and a title (spec sections 7.5, 7.8). */
export function BackHeader({ title, right, centered }: Props) {
  const navigate = useNavigate();
  return (
    <header className="flex items-center gap-3 px-[18px] pt-[max(env(safe-area-inset-top),12px)] pb-3">
      <button
        type="button"
        aria-label="Back"
        onClick={() => void navigate(-1)}
        className="border-line bg-surface flex size-11 shrink-0 items-center justify-center rounded-full border"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
      </button>
      <h1
        className={cn(
          'font-display min-w-0 flex-1 truncate text-[26px] leading-8 font-bold',
          centered && 'text-center',
        )}
      >
        {title}
      </h1>
      {right ?? (centered ? <span aria-hidden="true" className="size-11 shrink-0" /> : null)}
    </header>
  );
}
