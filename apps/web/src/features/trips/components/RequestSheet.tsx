import { useId, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';

export const MAX_MESSAGE = 1024;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hostName: string;
  destination: string;
  busy?: boolean;
  /** Called with the trimmed message, or null when none was written. */
  onSend: (message: string | null) => void;
};

/** Request to Join sheet (spec 8.4): optional message with a live counter. */
export function RequestSheet({ open, onOpenChange, hostName, destination, busy, onSend }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Request to Join" size="half" scrim="dark">
      <RequestForm hostName={hostName} destination={destination} busy={busy} onSend={onSend} />
    </Sheet>
  );
}

function RequestForm({
  hostName,
  destination,
  busy,
  onSend,
}: Pick<Props, 'hostName' | 'destination' | 'busy' | 'onSend'>) {
  const [text, setText] = useState('');
  const id = useId();
  const firstName = hostName.trim().split(/\s+/)[0] ?? hostName;
  return (
    <div className="flex flex-col gap-3 pt-2">
      <p className="text-muted text-sm">
        Interested in joining {firstName}’s trip to {destination}? If it is your first time with
        this host, check their profile before you travel.
      </p>
      <label htmlFor={id} className="sr-only">
        Message to the host
      </label>
      <textarea
        id={id}
        value={text}
        maxLength={MAX_MESSAGE}
        onChange={(e) => setText(e.target.value)}
        placeholder="Send the host a message with any requests you may have (optional)."
        rows={5}
        className="border-line focus:border-brand w-full resize-none rounded-[14px] border p-3 text-base outline-none"
      />
      <p aria-live="polite" className="text-subtle text-right text-xs">
        {text.length}/{MAX_MESSAGE} characters
      </p>
      <Button block disabled={busy} onClick={() => onSend(text.trim() || null)}>
        Send Request
      </Button>
    </div>
  );
}
