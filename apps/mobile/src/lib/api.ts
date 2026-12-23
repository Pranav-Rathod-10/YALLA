import { createYallaClient, type Problem } from '@yalla/api-client';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'yalla.token';
let cached: Session | null = null;

// expo-secure-store has no web implementation; fall back to localStorage there.
const storage =
  Platform.OS === 'web'
    ? {
        get: async () => globalThis.localStorage?.getItem(TOKEN_KEY) ?? null,
        set: async (v: string) => globalThis.localStorage?.setItem(TOKEN_KEY, v),
        del: async () => globalThis.localStorage?.removeItem(TOKEN_KEY),
      }
    : {
        get: () => SecureStore.getItemAsync(TOKEN_KEY),
        set: (v: string) => SecureStore.setItemAsync(TOKEN_KEY, v),
        del: () => SecureStore.deleteItemAsync(TOKEN_KEY),
      };

export type Session = { access: string; refresh: string };

function parse(raw: string | null): Session | null {
  try {
    const value = JSON.parse(raw ?? 'null') as Partial<Session> | null;
    return value?.access && value.refresh ? { access: value.access, refresh: value.refresh } : null;
  } catch {
    return null; // Saved by an older version of the app: sign in again.
  }
}

let onExpired: () => void = () => {};

export const sessionStore = {
  async load(): Promise<Session | null> {
    cached = parse(await storage.get());
    return cached;
  },
  async set(session: Session | null): Promise<void> {
    cached = session;
    if (session) await storage.set(JSON.stringify(session));
    else await storage.del();
  },
  /** Called when the server no longer accepts this sign-in. */
  onExpired(callback: () => void) {
    onExpired = callback;
  },
};

// Android emulator reaches the host machine on 10.0.2.2. Override with EXPO_PUBLIC_API_URL.
const baseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8000';
/** Where shared links lead. Sharing is hidden until the web app has a public address. */
export const webUrl = (process.env.EXPO_PUBLIC_WEB_URL ?? '').replace(/\/$/, '');
const authApi = createYallaClient({ baseUrl, getToken: () => null });

const RENEW_BEFORE_MS = 30_000;

function expiresAt(token: string): number {
  try {
    const body = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return (JSON.parse(atob(body)) as { exp: number }).exp * 1000;
  } catch {
    return 0;
  }
}

let renewing: Promise<string | null> | null = null;

async function renew(session: Session): Promise<string | null> {
  const { data, response } = await authApi.POST('/v1/auth/refresh', {
    body: { refresh_token: session.refresh },
  });
  // Signed out, or someone else signed in, while we were waiting.
  if (cached !== session) return cached?.access ?? null;
  if (data) {
    await sessionStore.set({ access: data.access_token, refresh: session.refresh });
    return data.access_token;
  }
  if (response.status === 401) onExpired();
  return null;
}

/** The access token lasts 15 minutes, so renew it just before it runs out. Requests sent
 * together share one renewal. With no connection this throws, and the person stays signed in. */
async function currentToken(): Promise<string | null> {
  const session = cached;
  if (!session) return null;
  if (expiresAt(session.access) - Date.now() > RENEW_BEFORE_MS) return session.access;
  renewing ??= renew(session).finally(() => {
    renewing = null;
  });
  return renewing;
}

export const api = createYallaClient({ baseUrl, getToken: currentToken });

export function unwrap<T>(result: { data?: T; error?: unknown }): T {
  if (result.error !== undefined || result.data === undefined) {
    const problem = result.error as Partial<Problem> | undefined;
    throw new Error(problem?.detail ?? 'Something went wrong');
  }
  return result.data;
}

/** `6:50 PM` in the given timezone, whatever the phone's timezone is. */
export const formatTime = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone });

/** `Sat, 22 Nov` in the given timezone. */
export const formatDay = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone,
  });

/** The departure window in the pickup city's time, whatever the phone's timezone is. */
export function formatWindow(departsAt: string, endsAt: string, timeZone: string): string {
  return `${formatDay(departsAt, timeZone)} · ${formatTime(departsAt, timeZone)} - ${formatTime(endsAt, timeZone)}`;
}
