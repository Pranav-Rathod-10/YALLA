import { ChevronRight, Receipt } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { toast } from '@/components/ui/Toaster';

/** "Add Expense" row for travellers and hosts. Expenses are not designed yet (spec 7.10). */
export function ExpenseRow() {
  return (
    <Card className="mx-[18px]">
      <button
        type="button"
        onClick={() => toast('Expenses are not designed yet')}
        className="flex min-h-14 w-full items-center gap-3 px-4 text-left"
      >
        <Receipt aria-hidden="true" className="text-brand size-6" />
        <span className="flex-1 text-base font-semibold">Add Expense</span>
        <ChevronRight aria-hidden="true" className="text-subtle size-5" />
      </button>
    </Card>
  );
}
