import { ChevronRight, type LucideIcon } from 'lucide-react';

type Props = {
  icon: LucideIcon;
  label: string;
  /** The chosen value. When set, the label shrinks above it. */
  value?: string;
  onClick: () => void;
};

/** Tappable row that opens a sheet (Destination, Starting from, Date, Departure time). */
export function FormRow({ icon: Icon, label, value, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="border-line bg-surface flex min-h-16 w-full items-center gap-3 rounded-[16px] border px-4 text-left"
    >
      <Icon aria-hidden="true" className="text-brand size-6 shrink-0" />
      <span className="min-w-0 flex-1">
        {value ? (
          <>
            <span className="text-subtle block text-xs">{label}</span>
            <span className="block truncate text-base font-semibold">{value}</span>
          </>
        ) : (
          <span className="text-muted text-base">{label}</span>
        )}
      </span>
      <ChevronRight aria-hidden="true" className="text-subtle size-5 shrink-0" />
    </button>
  );
}
