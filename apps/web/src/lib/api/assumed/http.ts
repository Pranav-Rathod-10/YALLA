import { env } from '@/lib/env';

import { currentToken } from '../client';
import { ApiError, toApiError } from '../errors';

/**
 * ASSUMED endpoints are not in the generated OpenAPI client yet (see docs/handoff/backend-gaps.md).
 * This small typed helper calls them with the same base URL, token and error shape. When the
 * backend ships an endpoint, regenerate the client (`pnpm gen:api`), switch the caller to `api`,
 * and delete the call from here.
 */
export async function assumedRequest<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  options: { query?: Record<string, string | undefined>; body?: unknown } = {},
): Promise<T> {
  const url = new URL(path, env.apiUrl);
  for (const [k, v] of Object.entries(options.query ?? {})) {
    if (v !== undefined) url.searchParams.set(k, v);
  }
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = await currentToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection.', 0, 'network');
  }
  const text = await res.text();
  const json = text ? (JSON.parse(text) as unknown) : null;
  if (!res.ok) throw toApiError(json, res.status);
  return json as T;
}
