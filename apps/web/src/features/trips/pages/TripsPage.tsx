import { DateStrip } from '../components/DateStrip';
import { FilterBar } from '../components/FilterBar';
import { PostTripButton } from '../components/PostTripButton';
import { TripList } from '../components/TripList';
import { useTripFilters } from '../useTripFilters';

export function TripsPage() {
  const { filters, setFilters, clearAll } = useTripFilters();
  return (
    <div className="flex flex-col gap-4 px-[18px] pt-5">
      <h1 className="sr-only">Trips</h1>
      <DateStrip value={filters.date} onChange={(date) => setFilters({ date })} />
      <FilterBar filters={filters} onChange={setFilters} />
      <h2 className="font-display text-[15px] font-semibold">Explore all trips</h2>
      <TripList filters={filters} onClearFilters={clearAll} />
      <PostTripButton />
    </div>
  );
}
