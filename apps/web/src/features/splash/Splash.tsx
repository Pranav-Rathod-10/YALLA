import { CabIcon } from '@/components/brand/CabIcon';

export function Splash() {
  return (
    <div
      role="status"
      aria-label="Loading Yalla"
      className="animate-fade-in flex min-h-dvh flex-col items-center justify-center gap-4 bg-brand text-brand-ink"
    >
      <CabIcon className="w-[130px]" />
      <p className="font-display text-center text-[38px] leading-none font-bold">Yalla</p>
    </div>
  );
}
