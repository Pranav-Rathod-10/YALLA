import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/cn';
import type { BoardMessage } from '@/lib/api/types';
import { formatTime } from '@yalla/shared';

type Props = { message: BoardMessage; mine: boolean; timeZone: string };

/** One chat line: system text, an incoming white bubble or an outgoing green one (spec 7.12). */
export function MessageBubble({ message, mine, timeZone }: Props) {
  if (message.kind === 'system') {
    return <p className="text-muted my-1 text-center text-sm">{message.text}</p>;
  }
  const time = formatTime(message.created_at, timeZone);
  return (
    <div className={cn('flex items-end gap-2', mine && 'flex-row-reverse')}>
      {mine || !message.sender ? null : <Avatar name={message.sender.name} size="sm" />}
      <div
        className={cn(
          'max-w-[78%] rounded-[18px] px-3.5 py-2.5',
          mine ? 'bg-brand text-brand-ink rounded-br-md' : 'bg-surface shadow-card rounded-bl-md',
        )}
      >
        {mine || !message.sender ? null : (
          <p className="text-brand-deep text-xs font-semibold">{message.sender.name}</p>
        )}
        <p className="text-base break-words whitespace-pre-wrap">{message.text}</p>
        <p className={cn('mt-0.5 text-right text-[11px]', mine ? 'text-brand-ink' : 'text-muted')}>
          {message.via_ai ? 'Sent with AI · ' : ''}
          {time}
        </p>
      </div>
    </div>
  );
}
