import { createBrowserRouter, type RouteObject } from 'react-router';

import { AuthProvider } from '@/features/auth/AuthProvider';
import { RequireAuth } from '@/features/auth/RequireAuth';

import { ErrorScreen } from './ErrorScreen';
import { PhoneFrame } from './layouts/PhoneFrame';
import { StackLayout } from './layouts/StackLayout';
import { TabLayout } from './layouts/TabLayout';

const tabPages: RouteObject[] = [
  {
    path: '/',
    lazy: async () => ({
      Component: (await import('@/features/home/pages/HomePage')).HomePage,
    }),
  },
  {
    path: '/trips',
    lazy: async () => ({
      Component: (await import('@/features/trips/pages/TripsPage')).TripsPage,
    }),
  },
  {
    path: '/requests',
    lazy: async () => ({
      Component: (await import('@/features/requests/pages/RequestsPage')).RequestsPage,
    }),
  },
  {
    path: '/social',
    lazy: async () => ({
      Component: (await import('@/features/social/pages/SocialPage')).SocialPage,
    }),
  },
];

const stackPages: RouteObject[] = [
  {
    path: '/trips/:tripId',
    lazy: async () => ({
      Component: (await import('@/features/trips/pages/TripDetailsPage')).TripDetailsPage,
    }),
  },
  {
    path: '/t/:tripId',
    lazy: async () => ({
      Component: (await import('@/features/trips/pages/TripLinkPage')).TripLinkPage,
    }),
  },
  {
    path: '/e/:eventId',
    lazy: async () => ({
      Component: (await import('@/features/social/pages/EventLinkPage')).EventLinkPage,
    }),
  },
  {
    path: '/trips/:tripId/board',
    lazy: async () => ({
      Component: (await import('@/features/board/pages/TripBoardPage')).TripBoardPage,
    }),
  },
  {
    path: '/trips/:tripId/manage',
    lazy: async () => ({
      Component: (await import('@/features/manage/pages/ManagePage')).ManagePage,
    }),
  },
  {
    path: '/trips/:tripId/edit',
    lazy: async () => ({
      Component: (await import('@/features/manage/pages/EditTripPage')).EditTripPage,
    }),
  },
  {
    path: '/post-trip',
    lazy: async () => ({
      Component: (await import('@/features/post-trip/pages/PostTripPage')).PostTripPage,
    }),
  },
  {
    path: '/alerts',
    lazy: async () => ({
      Component: (await import('@/features/alerts/pages/AlertsPage')).AlertsPage,
    }),
  },
  {
    path: '/about',
    lazy: async () => ({
      Component: (await import('@/features/profile/pages/AboutPage')).AboutPage,
    }),
  },
  {
    path: '/profile/places',
    lazy: async () => ({
      Component: (await import('@/features/profile/pages/SavedPlacesPage')).SavedPlacesPage,
    }),
  },
  {
    path: '/profile/assistants',
    lazy: async () => ({
      Component: (await import('@/features/profile/pages/AssistantsPage')).AssistantsPage,
    }),
  },
  {
    path: '/profile',
    lazy: async () => ({
      Component: (await import('@/features/profile/pages/ProfilePage')).ProfilePage,
    }),
  },
];

// Development-only gallery of the UI kit; tree-shaken out of production builds.
const devPages: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/kit',
        lazy: async () => ({
          Component: (await import('@/features/dev/KitPage')).KitPage,
        }),
      },
    ]
  : [];

export const routes: RouteObject[] = [
  {
    element: <PhoneFrame />,
    errorElement: <ErrorScreen />,
    children: [
      {
        element: <AuthProvider />,
        children: [
          {
            path: '/sign-in/*',
            lazy: async () => ({
              Component: (await import('@/features/auth/pages/SignInPage')).SignInPage,
            }),
          },
          {
            path: '/sign-up/*',
            lazy: async () => ({
              Component: (await import('@/features/auth/pages/SignUpPage')).SignUpPage,
            }),
          },
          {
            element: <RequireAuth />,
            children: [
              { element: <TabLayout />, children: tabPages },
              { element: <StackLayout />, children: [...stackPages, ...devPages] },
            ],
          },
          {
            path: '*',
            lazy: async () => ({
              Component: (await import('@/features/not-found/NotFoundPage')).NotFoundPage,
            }),
          },
        ],
      },
    ],
  },
];

export const router = createBrowserRouter(routes);
