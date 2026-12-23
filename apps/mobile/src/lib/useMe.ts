import { useQuery } from '@tanstack/react-query';

import { api, unwrap } from './api';

/** The signed-in user. */
export const useMe = () =>
  useQuery({ queryKey: ['me'], queryFn: async () => unwrap(await api.GET('/v1/me')) });
