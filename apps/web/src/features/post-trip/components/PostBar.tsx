import { Button } from '@/components/ui/Button';

export const MISSING_MESSAGE = 'Add destination, starting point, date and departure time to post.';

export const MISSING_PRICE = 'Add your places, date, departure time and a price to post.';

type Props = {
  /** Show the "add the missing fields" message above the button. */
  showMissing: boolean;
  missing?: string;
  busy?: boolean;
  /** Button text. */
  label?: string;
  onPost: () => void;
};

/** Fixed bottom bar with the green Post Trip button (spec 7.5). */
export function PostBar({
  showMissing,
  missing = MISSING_MESSAGE,
  busy,
  label = 'Post Trip',
  onPost,
}: Props) {
  return (
    <div className="bg-surface-gray fixed inset-x-0 bottom-0 z-10 mx-auto flex w-full max-w-[480px] flex-col gap-2 px-[18px] pt-3 pb-[max(env(safe-area-inset-bottom),16px)] shadow-[0_-8px_24px_rgb(0_0_0/0.06)]">
      {showMissing ? (
        <p role="alert" className="text-danger text-center text-sm">
          {missing}
        </p>
      ) : null}
      <Button block disabled={busy} onClick={onPost}>
        {label}
      </Button>
    </div>
  );
}
