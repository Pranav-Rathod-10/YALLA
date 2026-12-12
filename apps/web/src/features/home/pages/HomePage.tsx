import { ShortcutCards } from '../components/ShortcutCards';

export function HomePage() {
  return (
    <div className="flex flex-col gap-4 px-[18px] pt-5">
      <h1 className="sr-only">Home</h1>
      <ShortcutCards />
    </div>
  );
}
