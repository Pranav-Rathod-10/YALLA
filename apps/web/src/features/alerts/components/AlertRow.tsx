import type { Alert } from '@yalla/api-client';
import { Link } from 'react-router';

import { Avatar } from '@/components/ui/Avatar';
import { formatAlertDate } from '@/lib/format';

/** One alert: avatar, text with the person's name in bold, grey date (spec 7.8). */
export function AlertRow({ alert }: { alert: Alert }) {
  const name = alert.actor?.name;
  const body = (
    <>
      <Avatar name={name ?? 'Yalla'} />
      <div className="min-w-0 flex-1">
        <p className="text-base">
          {name ? <strong>{name}</strong> : null} {alert.text}
        </p>
        <p className="text-muted text-xs">{formatAlertDate(alert.created_at)}</p>
      </div>
    </>
  );
  const className = 'flex items-center gap-3 px-[18px] py-3';
  return alert.trip_id ? (
    <Link to={`/trips/${alert.trip_id}`} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
