import { SendHorizontal } from 'lucide-react';
import { useState, type FormEvent } from 'react';

type Props = {
  /** Called with the trimmed text; return a rejected promise to keep the text in the box. */
  onSend: (text: string) => Promise<unknown>;
};

/** Message box with a send button, pinned to the bottom of the Trip Board (spec 7.12). */
export function Composer({ onSend }: Props) {
  const [text, setText] = useState('');
  const trimmed = text.trim();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!trimmed) return;
    const sending = trimmed;
    setText('');
    // On failure the hook has already told the user; put the words back so nothing is lost.
    onSend(sending).catch(() => setText((current) => current || sending));
  };

  return (
    <form
      onSubmit={submit}
      className="bg-surface-gray sticky bottom-0 mx-auto flex w-full max-w-[480px] items-center gap-2 px-[18px] pt-3 pb-[max(env(safe-area-inset-bottom),16px)] shadow-[0_-8px_24px_rgb(0_0_0/0.06)]"
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label="Message"
        placeholder="Write a message"
        autoComplete="off"
        className="border-line bg-surface focus:border-brand h-12 min-w-0 flex-1 rounded-full border px-4 text-base outline-none"
      />
      <button
        type="submit"
        aria-label="Send message"
        disabled={!trimmed}
        className="bg-brand text-brand-ink flex size-12 shrink-0 items-center justify-center rounded-full disabled:opacity-50"
      >
        <SendHorizontal aria-hidden="true" className="size-5" />
      </button>
    </form>
  );
}
