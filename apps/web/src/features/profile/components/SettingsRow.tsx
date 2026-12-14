import { ChevronRight } from 'lucide-react';

import { toast } from '@/components/ui/Toaster';

type Props = { label: string; value?: string };

/**
 * Profile row with an optional value and a chevron. Editing and the settings screens are not
 * designed yet (spec 13), so a tap only says so.
 */
export function SettingsRow({ label, value }: Props) {
  return (
    <button
      type="button"
      onClick={() => toast(`${label} is not available yet`)}
      className="flex min-h-14 w-full items-center gap-3 px-4 text-left"
    >
      <span className="flex-1 text-base">{label}</span>
      {value ? <span className="text-muted text-base">{value}</span> : null}
      <ChevronRight aria-hidden="true" className="text-subtle size-5" />
    </button>
  );
}
