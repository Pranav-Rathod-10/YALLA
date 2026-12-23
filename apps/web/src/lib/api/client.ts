import { createYallaClient } from '@yalla/api-client';

import { env } from '@/lib/env';

type TokenGetter = () => string | null | Promise<string | null>;

let getToken: TokenGetter = () => null;

/** Registers where the session token comes from (set by the auth provider). */
export function setTokenGetter(getter: TokenGetter) {
  getToken = getter;
}

/** The current session token, for the few calls the generated client does not cover yet. */
export const currentToken = () => getToken();

export const api = createYallaClient({
  baseUrl: env.apiUrl,
  getToken: () => getToken(),
});
