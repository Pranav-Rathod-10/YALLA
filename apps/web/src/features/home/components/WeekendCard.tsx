import { Sun } from 'lucide-react';

import { Card } from '@/components/ui/Card';

/** Wide "Weekend getaways" card. No action yet (spec 7.2). */
export function WeekendCard() {
  return (
    <Card className="flex items-center justify-between p-4">
      <div>
        <h2 className="font-display text-[15px] font-bold tracking-wide uppercase">
          Weekend getaways
        </h2>
        <p className="text-muted mt-1 text-[13px]">Quick trips this Sat and Sun</p>
      </div>
      <Sun aria-hidden="true" className="text-warn-fill size-10" strokeWidth={1.5} />
    </Card>
  );
}
