import { BackHeader } from '@/components/layout/BackHeader';
import { Card } from '@/components/ui/Card';

const CREDITS = [
  {
    href: 'https://www.openstreetmap.org/copyright',
    name: '© OpenStreetMap contributors',
    what: 'Maps, places and roads, under the Open Database License',
  },
  { href: 'https://project-osrm.org', name: 'OSRM', what: 'Driving routes and times' },
  { href: 'https://photon.komoot.io', name: 'Photon by komoot', what: 'Place search' },
];

/** About Yalla. The map credits here are a licence condition: do not remove them. */
export function AboutPage() {
  return (
    <div className="bg-surface-gray min-h-dvh pb-10">
      <BackHeader title="About" centered />
      <div className="flex flex-col gap-4 px-[18px] pt-2">
        <Card className="p-4">
          <p className="text-base">
            Yalla helps people going the same way share a ride and its cost. You pay each other
            directly; Yalla takes no money.
          </p>
        </Card>
        <section aria-labelledby="credits">
          <h2 id="credits" className="font-display mb-2 text-[17px] font-semibold">
            Map credits
          </h2>
          <Card>
            <ul className="divide-line divide-y">
              {CREDITS.map((c) => (
                <li key={c.href}>
                  <a href={c.href} target="_blank" rel="noreferrer" className="block px-4 py-3">
                    <span className="text-brand-deep block text-base font-semibold">{c.name}</span>
                    <span className="text-muted block text-sm">{c.what}</span>
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      </div>
    </div>
  );
}
