import { createBrowserRouter, type RouteObject } from 'react-router';

import { PhoneFrame } from './layouts/PhoneFrame';

const pages: RouteObject[] = [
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
    path: '/trips/:tripId',
    lazy: async () => ({
      Component: (await import('@/features/trips/pages/TripDetailsPage')).TripDetailsPage,
    }),
  },
  {
    path: '/post-trip',
    lazy: async () => ({
      Component: (await import('@/features/post-trip/pages/PostTripPage')).PostTripPage,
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
  {
    path: '/alerts',
    lazy: async () => ({
      Component: (await import('@/features/alerts/pages/AlertsPage')).AlertsPage,
    }),
  },
  {
    path: '/profile',
    lazy: async () => ({
      Component: (await import('@/features/profile/pages/ProfilePage')).ProfilePage,
    }),
  },
];

export const routes: RouteObject[] = [{ element: <PhoneFrame />, children: pages }];

export const router = createBrowserRouter(routes);
