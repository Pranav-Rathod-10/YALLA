import { useClerk } from '@clerk/react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { toast } from '@/components/ui/Toaster';
import { useDisplayName } from '@/features/auth/useDisplayName';
import { formatAlertDate } from '@yalla/shared';
import type { MeProfile } from '@/lib/api/types';

import { useMe } from '../api';
import { SettingsRow } from '../components/SettingsRow';

const GENDER: Record<MeProfile['gender'], string> = {
  female: 'Female',
  male: 'Male',
  other: 'Other',
  undisclosed: 'Prefer not to say',
};

const memberSince = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

/** Profile: stats, About you, Settings and Log out (spec 7.9). */
export function ProfilePage() {
  const navigate = useNavigate();
  const { data: me, isPending } = useMe();
  const name = useDisplayName() ?? me?.name ?? '';
  const { signOut } = useClerk();
  const client = useQueryClient();
  const [leaving, setLeaving] = useState(false);

  const logOut = async () => {
    setLeaving(true);
    try {
      await signOut();
      // Forget the cached data so the next person to sign in never sees it.
      client.clear();
      void navigate('/sign-in', { replace: true });
    } catch {
      setLeaving(false);
      toast('Could not log out. Try again.');
    }
  };

  return (
    <div className="bg-surface-gray min-h-dvh pb-10">
      <h1 className="sr-only">Profile</h1>
      <header className="bg-surface px-[18px] pt-[max(env(safe-area-inset-top),12px)] pb-3">
        <button
          type="button"
          aria-label="Back"
          onClick={() => void navigate(-1)}
          className="border-line flex size-11 items-center justify-center rounded-full border"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
        </button>
      </header>

      <div className="flex flex-col gap-4 px-[18px] pt-4">
        {isPending ? (
          <div aria-busy="true" className="flex flex-col gap-4">
            <Skeleton className="h-56 rounded-[18px]" />
            <Skeleton className="h-52 rounded-[18px]" />
          </div>
        ) : me ? (
          <>
            <Card className="flex flex-col items-center gap-3 p-5">
              <Avatar name={name} size="lg" own />
              <dl className="flex w-full justify-around text-center">
                <Stat label="Trips" value={String(me.trips_count)} />
                <Stat label="Buddies" value={String(me.buddies_count)} />
                <Stat label="Rating" value={me.rating === null ? '–' : me.rating.toFixed(1)} />
              </dl>
              <p className="font-display text-xl font-semibold">{name}</p>
              {me.last_trip_at ? (
                <p className="text-muted text-sm">
                  Last trip on {formatAlertDate(me.last_trip_at)}
                </p>
              ) : null}
            </Card>

            <section aria-labelledby="about-you">
              <h2 id="about-you" className="font-display mb-2 text-[17px] font-semibold">
                About you
              </h2>
              <Card className="divide-line divide-y">
                <SettingsRow label="Age" value={me.age === null ? undefined : String(me.age)} />
                <SettingsRow label="Gender" value={GENDER[me.gender]} />
                <SettingsRow label="Home base" value={me.home_place?.name} to="/profile/places" />
                <SettingsRow label="Member since" value={memberSince(me.created_at)} />
              </Card>
            </section>

            <section aria-labelledby="settings">
              <h2 id="settings" className="font-display mb-2 text-[17px] font-semibold">
                Settings
              </h2>
              <Card className="divide-line divide-y">
                <SettingsRow label="Edit profile" />
                <SettingsRow label="Saved places" to="/profile/places" />
                <SettingsRow label="AI assistants" to="/profile/assistants" />
                <SettingsRow label="Notifications" />
                <SettingsRow label="Privacy and safety" />
                <SettingsRow label="Language" value="English" />
                <SettingsRow label="Help and support" />
                <SettingsRow label="About" to="/about" />
              </Card>
            </section>
          </>
        ) : null}

        <Button variant="danger" block disabled={leaving} onClick={() => void logOut()}>
          Log out
        </Button>
        <p className="text-subtle text-center text-xs">Yalla v0.1</p>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dd className="font-display text-xl font-bold">{value}</dd>
      <dt className="text-muted text-sm">{label}</dt>
    </div>
  );
}
