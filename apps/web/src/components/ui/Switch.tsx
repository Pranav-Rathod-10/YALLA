import { Switch as SwitchPrimitive } from 'radix-ui';
import { useId } from 'react';

type Props = {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** Optional helper text under the label. */
  description?: string;
  disabled?: boolean;
};

/** Labelled on/off switch (Females only, Share cost, Trip full). */
export function Switch({ label, checked, onCheckedChange, description, disabled }: Props) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="text-base font-semibold">
          {label}
        </label>
        {description ? <p className="text-muted mt-0.5 text-sm">{description}</p> : null}
      </div>
      <SwitchPrimitive.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className="disabled:opacity-50 data-[state=checked]:bg-brand data-[state=unchecked]:bg-line relative h-8 w-14 shrink-0 rounded-full transition-colors"
      >
        <SwitchPrimitive.Thumb className="bg-surface block size-7 translate-x-0.5 rounded-full shadow transition-transform data-[state=checked]:translate-x-[26px]" />
      </SwitchPrimitive.Root>
    </div>
  );
}
