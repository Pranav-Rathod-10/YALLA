import { createYallaClient, type Problem } from '@yalla/api-client';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'yalla.token';
let cached: string | null = null;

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

export const tokenStore = {
  async load(): Promise<string | null> {
    cached = await storage.get();
    return cached;
  },
  async set(token: string | null): Promise<void> {
    cached = token;
    if (token) await storage.set(token);
    else await storage.del();
  },
  get: (): string | null => cached,
};

// Android emulator reaches the host machine on 10.0.2.2. Override with EXPO_PUBLIC_API_URL.
export const api = createYallaClient({
  baseUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8000',
  getToken: tokenStore.get,
});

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

/** The departure window in the pickup city's time, whatever the phone's timezone is. */
export function formatWindow(departsAt: string, endsAt: string, timeZone: string): string {
  const start = new Date(departsAt);
  const day = start.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone,
  });
  return `${day} · ${formatTime(departsAt, timeZone)} - ${formatTime(endsAt, timeZone)}`;
}
