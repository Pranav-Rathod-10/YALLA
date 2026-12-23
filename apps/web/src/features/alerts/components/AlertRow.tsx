import type { Alert } from '@yalla/api-client';
import { Link } from 'react-router';

import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/cn';
import { formatAlertDate } from '@yalla/shared';

import { alertPath } from '../route';

/** One alert: avatar, text with the person's name in bold, grey date (spec 7.8). */
export function AlertRow({ alert, fresh }: { alert: Alert; fresh?: boolean }) {
  const name = alert.actor?.name;
  const body = (
    <>
      <Avatar name={name ?? 'Yalla'} />
      <div className="min-w-0 flex-1">
        <p className="text-base">
          {name ? <strong>{name}</strong> : null} {alert.text}
        </p>
        <p className="text-muted text-xs">
          {formatAlertDate(alert.created_at)}
          {fresh ? <span className="sr-only"> (new)</span> : null}
        </p>
      </div>
    </>
  );
  const className = cn('flex items-center gap-3 px-[18px] py-3', fresh && 'bg-brand-tint/40');
  const to = alertPath(alert);
  return to ? (
    <Link to={to} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
