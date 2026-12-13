import { Outlet } from 'react-router';

import { SplashGate } from '@/features/splash/SplashGate';

import { OfflineBanner } from './OfflineBanner';

/**
 * On phones the app fills the screen. On wider screens it stays a phone-width column,
 * centred on a neutral page (decision: docs/plans/web-app-plan.md, section 1).
 */
export function PhoneFrame() {
  return (
    <div className="flex min-h-dvh justify-center bg-line">
      <div
        data-testid="phone-frame"
        className="relative min-h-dvh w-full max-w-[480px] bg-surface-gray md:shadow-card"
      >
        <OfflineBanner />
        <SplashGate>
          <Outlet />
        </SplashGate>
      </div>
    </div>
  );
}
