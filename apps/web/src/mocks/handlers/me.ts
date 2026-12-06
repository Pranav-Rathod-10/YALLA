import { http, HttpResponse } from 'msw';

import { me } from '../data/users';

export const meHandlers = [http.get('*/v1/me', () => HttpResponse.json(me))];
