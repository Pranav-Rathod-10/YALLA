import type { ReactNode } from 'react';

type Props = {
  title: string;
  description?: string;
  /** Small illustration or icon above the title. */
  icon?: ReactNode;
  /** Optional action, e.g. a "Clear filter" button. */
  action?: ReactNode;
};

export function EmptyState({ title, description, icon, action }: Props) {
  return (
    <div className="flex flex-col items-center gap-2 px-[18px] py-12 text-center">
      {icon ? <div className="text-subtle mb-2">{icon}</div> : null}
      <p className="font-display text-lg font-semibold">{title}</p>
      {description ? <p className="text-muted max-w-xs text-sm">{description}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
