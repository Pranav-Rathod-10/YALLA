import { meHandlers } from './me';
import { placeHandlers } from './places';

export const handlers = [...meHandlers, ...placeHandlers];
