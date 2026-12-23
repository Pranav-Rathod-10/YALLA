import { useId, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';

const MAX_TEXT = 1024;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** What this message is for, or the query being answered. */
  intro: string;
  placeholder: string;
  sendLabel: string;
  busy?: boolean;
  onSend: (text: string) => void;
};

/** Sheet with one required message: a rider's query, or the host's reply to it. */
export function QuerySheet({ open, onOpenChange, title, ...form }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={title} size="half" scrim="dark">
      <QueryForm {...form} />
    </Sheet>
  );
}

function QueryForm({
  intro,
  placeholder,
  sendLabel,
  busy,
  onSend,
}: Omit<Props, 'open' | 'onOpenChange' | 'title'>) {
  const [text, setText] = useState('');
  const id = useId();
  return (
    <div className="flex flex-col gap-3 pt-2">
      <p className="text-muted text-sm break-words">{intro}</p>
      <label htmlFor={id} className="sr-only">
        Message
      </label>
      <textarea
        id={id}
        value={text}
        maxLength={MAX_TEXT}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        rows={4}
        className="border-line focus:border-brand w-full resize-none rounded-[14px] border p-3 text-base outline-none"
      />
      <Button block disabled={busy || !text.trim()} onClick={() => onSend(text.trim())}>
        {sendLabel}
      </Button>
    </div>
  );
}
