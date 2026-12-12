import { meHandlers } from './me';
import { placeHandlers } from './places';
import { tripHandlers } from './trips';

export const handlers = [...meHandlers, ...placeHandlers, ...tripHandlers];
