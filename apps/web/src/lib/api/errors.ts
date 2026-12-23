import type { Problem } from '@yalla/api-client';

/** Error thrown for any failed API call. Carries the API's RFC 7807 problem fields. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

const FALLBACK = 'Something went wrong. Please try again.';

export function toApiError(error: unknown, status = 0): ApiError {
  if (error instanceof ApiError) return error;
  const problem = error as Partial<Problem> | null | undefined;
  if (problem && typeof problem === 'object') {
    return new ApiError(
      problem.detail ?? problem.title ?? FALLBACK,
      problem.status ?? status,
      problem.code ?? 'unknown',
    );
  }
  return new ApiError(FALLBACK, status, 'unknown');
}

/** The server's reason when it refused the request (4xx), otherwise the given message. */
export function reasonOr(err: unknown, message: string): string {
  const refused = err instanceof ApiError && err.status >= 400 && err.status < 500;
  return refused && err.message !== FALLBACK ? err.message : message;
}

/** Throws an ApiError for a failed call that has no response body to return (204s). */
export function ensureOk(result: { error?: unknown; response?: Response }): void {
  if (result.error !== undefined || (result.response && !result.response.ok)) {
    throw toApiError(result.error, result.response?.status);
  }
}

/** Unwraps an openapi-fetch result, throwing an ApiError for failures. */
export function unwrap<T>(result: { data?: T; error?: unknown; response?: Response }): T {
  if (result.error !== undefined || result.data === undefined) {
    throw toApiError(result.error, result.response?.status);
  }
  return result.data;
}
