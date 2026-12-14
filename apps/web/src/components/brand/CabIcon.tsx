type Props = { className?: string };

/** Simple first-draft cab mark (spec section 2): a taxi with a roof sign. */
export function CabIcon({ className }: Props) {
  return (
    <svg
      viewBox="0 0 130 80"
      fill="none"
      stroke="currentColor"
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M52 14h26l6 10H46z" />
      <path d="M12 52V40c0-4 3-7 7-8l16-4 11-12h42l12 12 8 4c5 1 8 4 8 8v12" />
      <path d="M8 52h114" />
      <circle cx="36" cy="58" r="9" fill="currentColor" />
      <circle cx="94" cy="58" r="9" fill="currentColor" />
    </svg>
  );
}
