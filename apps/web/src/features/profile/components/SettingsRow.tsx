import { ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router';

import { toast } from '@/components/ui/Toaster';

type Props = { label: string; value?: string; /** Screen it opens. */ to?: string };

/**
 * Profile row with an optional value and a chevron. Rows without a screen yet (spec 13) only say
 * so when tapped.
 */
export function SettingsRow({ label, value, to }: Props) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => (to ? void navigate(to) : toast(`${label} is not available yet`))}
      className="flex min-h-14 w-full items-center gap-3 px-4 text-left"
    >
      <span className="flex-1 text-base">{label}</span>
      {value ? <span className="text-muted text-base">{value}</span> : null}
      <ChevronRight aria-hidden="true" className="text-subtle size-5" />
    </button>
  );
}
