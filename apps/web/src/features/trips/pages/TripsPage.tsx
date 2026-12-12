import { TripList } from '../components/TripList';

export function TripsPage() {
  return (
    <div className="flex flex-col gap-3 px-[18px] pt-5">
      <h1 className="sr-only">Trips</h1>
      <h2 className="font-display text-[15px] font-semibold">Explore all trips</h2>
      <TripList filters={{}} />
    </div>
  );
}
