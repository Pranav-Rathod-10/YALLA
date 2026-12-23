import { yallaPicks } from '@yalla/shared';

/** Blue "Yalla Picks" block with three white cards. No action yet (spec 7.2). */
export function YallaPicks() {
  return (
    <section
      aria-labelledby="picks-title"
      className="bg-time-pill grid grid-cols-2 gap-2.5 rounded-[20px] p-3.5"
    >
      <h2
        id="picks-title"
        className="font-display text-brand-ink flex items-center justify-center p-1.5 text-center text-2xl leading-tight font-bold italic"
      >
        Yalla Picks
      </h2>
      <ul className="contents">
        {yallaPicks.map(({ title, line }) => (
          <li key={title} className="bg-surface min-h-[104px] rounded-[14px] px-4 py-[18px]">
            <p className="font-display text-[15px] leading-tight font-bold uppercase">{title}</p>
            <p className="text-muted mt-1.5 text-[13px] leading-snug">{line}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
