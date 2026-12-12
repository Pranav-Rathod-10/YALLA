import { ShortcutCards } from '../components/ShortcutCards';
import { WeekendCard } from '../components/WeekendCard';
import { YallaPicks } from '../components/YallaPicks';

export function HomePage() {
  return (
    <div className="flex flex-col gap-4 px-[18px] pt-5">
      <h1 className="sr-only">Home</h1>
      <ShortcutCards />
      <WeekendCard />
      <YallaPicks />
    </div>
  );
}
