import { Landmark, Mountain, Umbrella, type LucideIcon } from 'lucide-react';

const picks: { title: string; icon: LucideIcon }[] = [
  { title: 'Beach hopping', icon: Umbrella },
  { title: 'Falls and treks', icon: Mountain },
  { title: 'Heritage drives', icon: Landmark },
];

/** Blue "Yalla Picks" block with three white cards. No action yet (spec 7.2). */
export function YallaPicks() {
  return (
    <section aria-labelledby="picks-title" className="bg-time-pill rounded-[22px] p-4">
      <h2
        id="picks-title"
        className="font-display mb-3 text-[17px] font-bold tracking-wide text-brand-ink uppercase"
      >
        Yalla Picks
      </h2>
      <ul className="grid grid-cols-3 gap-2.5">
        {picks.map(({ title, icon: Icon }) => (
          <li
            key={title}
            className="bg-surface flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-[16px] p-2 text-center"
          >
            <Icon aria-hidden="true" className="text-time-pill size-7" strokeWidth={1.75} />
            <span className="text-[13px] leading-tight font-semibold">{title}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
