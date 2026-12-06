import { describe, expect, it } from 'vitest';

import { ApiError, toApiError, unwrap } from './errors';

describe('toApiError', () => {
  it('reads RFC 7807 problem fields', () => {
    const err = toApiError({
      title: 'Conflict',
      status: 409,
      code: 'no_seats',
      detail: 'No seats left.',
    });
    expect(err).toBeInstanceOf(ApiError);
    expect(err.message).toBe('No seats left.');
    expect(err.status).toBe(409);
    expect(err.code).toBe('no_seats');
  });

  it('falls back to a friendly message', () => {
    expect(toApiError(undefined, 500).message).toMatch(/something went wrong/i);
  });
});

describe('unwrap', () => {
  it('returns data on success', () => {
    expect(unwrap({ data: { id: 1 } })).toEqual({ id: 1 });
  });

  it('throws an ApiError on failure', () => {
    expect(() =>
      unwrap({ error: { detail: 'Nope', status: 403, code: 'forbidden', title: 'x' } }),
    ).toThrow('Nope');
  });
});
