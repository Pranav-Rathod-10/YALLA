import { Avatar } from './Avatar';

type Props = {
  names: string[];
  /** How many avatars to show before stopping (spec 7.3: up to 4). */
  max?: number;
};

/** Overlapping avatars shown on trip cards. */
export function AvatarStack({ names, max = 4 }: Props) {
  const shown = names.slice(0, max);
  return (
    <span className="flex items-center" data-testid="avatar-stack">
      {shown.map((name, i) => (
        <Avatar
          key={`${name}-${i}`}
          name={name}
          size="sm"
          className={i === 0 ? 'ring-2 ring-surface' : '-ml-2 ring-2 ring-surface'}
        />
      ))}
    </span>
  );
}
