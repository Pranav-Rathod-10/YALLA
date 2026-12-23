import { Art } from '@/components/ui/Art';
import { Card } from '@/components/ui/Card';

/** Wide "Weekend getaways" card. No action yet (spec 7.2). */
export function WeekendCard() {
  return (
    <Card className="relative h-[112px] overflow-hidden px-4 py-[18px]">
      <h2 className="font-display text-[15px] font-bold tracking-wide uppercase">
        Weekend getaways
      </h2>
      <p className="text-muted mt-1 max-w-[160px] text-[13px] leading-snug">
        Quick trips this Sat and Sun
      </p>
      <Art name="weekend" className="absolute right-2.5 bottom-0 h-[104px] w-[130px]" />
    </Card>
  );
}
