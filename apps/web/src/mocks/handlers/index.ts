import { alertHandlers } from './alerts';
import { boardHandlers } from './board';
import { eventHandlers } from './events';
import { meHandlers } from './me';
import { placeHandlers } from './places';
import { requestHandlers } from './requests';
import { tripHandlers } from './trips';

export const handlers = [
  ...meHandlers,
  ...placeHandlers,
  ...requestHandlers,
  ...tripHandlers,
  ...boardHandlers,
  ...eventHandlers,
  ...alertHandlers,
];
