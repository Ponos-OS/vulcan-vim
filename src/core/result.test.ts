import { describe, expect, it } from 'vitest';

import { attempt, attemptAsync, err, ok } from './result.ts';

describe('result', () => {
  it('wraps a value and an error', () => {
    expect(ok(1)).toEqual({ ok: true, value: 1 });
    expect(err('nope')).toEqual({ ok: false, error: 'nope' });
  });

  describe('attempt', () => {
    it('returns the value of a function that succeeds', () => {
      expect(attempt(() => 7)).toEqual({ ok: true, value: 7 });
    });

    it('returns the error of a function that throws', () => {
      const boom = new Error('boom');

      expect(
        attempt(() => {
          throw boom;
        }),
      ).toEqual({ ok: false, error: boom });
    });

    it('wraps a thrown non-error in an Error', () => {
      const result = attempt(() => {
        throw 'text';
      });

      expect(result.ok ? undefined : result.error.message).toBe('text');
    });
  });

  describe('attemptAsync', () => {
    it('returns the resolved value', async () => {
      expect(await attemptAsync(async () => 7)).toEqual({
        ok: true,
        value: 7,
      });
    });

    it('returns the rejection as an error', async () => {
      const boom = new Error('boom');

      expect(await attemptAsync(() => Promise.reject(boom))).toEqual({
        ok: false,
        error: boom,
      });
    });
  });
});
